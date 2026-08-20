import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { db } from '../db/index.js';
import { users, articles } from '../db/schema.js';
import pool from '../services/database.js';
import { eq, sql, desc } from 'drizzle-orm';
import bcrypt from 'bcrypt';

const ADMIN_COOKIE_NAME = 'news_admin_session';
const JWT_SECRET = process.env.JWT_SECRET || process.env.ADMIN_SESSION_SECRET || 'local-dev-jwt-secret';
const TOKEN_EXPIRY = '8h';
const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';

function md5crypt(password, salt) {
  const magic = '$1$';
  let ctx = crypto.createHash('md5');
  ctx.update(password);
  ctx.update(magic);
  ctx.update(salt);

  let ctx1 = crypto.createHash('md5');
  ctx1.update(password);
  ctx1.update(salt);
  ctx1.update(password);
  let final1 = ctx1.digest();

  for (let pl = password.length; pl > 0; pl -= 16) {
    ctx.update(final1.slice(0, pl > 16 ? 16 : pl));
  }

  for (let i = password.length; i > 0; i >>= 1) {
    if (i & 1) {
      ctx.update(Buffer.from([0]));
    } else {
      ctx.update(password[0]);
    }
  }

  let final = ctx.digest();

  for (let i = 0; i < 1000; i++) {
    let ctx2 = crypto.createHash('md5');
    if (i & 1) {
      ctx2.update(password);
    } else {
      ctx2.update(final);
    }

    if (i % 3) {
      ctx2.update(salt);
    }

    if (i % 7) {
      ctx2.update(password);
    }

    if (i & 1) {
      ctx2.update(final);
    } else {
      ctx2.update(password);
    }

    final = ctx2.digest();
  }

  const itoa64 = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  function to64(v, n) {
    let s = '';
    while (--n >= 0) {
      s += itoa64[v & 0x3f];
      v >>= 6;
    }
    return s;
  }

  let l = (final[0] << 16) | (final[6] << 8) | final[12];
  let res = to64(l, 4);
  l = (final[1] << 16) | (final[7] << 8) | final[13];
  res += to64(l, 4);
  l = (final[2] << 16) | (final[8] << 8) | final[14];
  res += to64(l, 4);
  l = (final[3] << 16) | (final[9] << 8) | final[15];
  res += to64(l, 4);
  l = (final[4] << 16) | (final[10] << 8) | final[5];
  res += to64(l, 4);
  l = final[11];
  res += to64(l, 2);

  return magic + salt + '$' + res;
}

async function verifyPassword(password, hashOrPlain) {
  if (!hashOrPlain) return false;

  // 1. bcrypt check
  try {
    if (hashOrPlain.startsWith('$2a$') || hashOrPlain.startsWith('$2b$') || hashOrPlain.startsWith('$2y$')) {
      return await bcrypt.compare(password, hashOrPlain);
    }
  } catch (err) {}

  // 2. md5-crypt check ($1$)
  if (hashOrPlain.startsWith('$1$')) {
    const parts = hashOrPlain.split('$');
    const salt = parts[2];
    if (salt && md5crypt(password, salt) === hashOrPlain) {
      return true;
    }
  }

  // 3. General bcrypt fallback
  try {
    const match = await bcrypt.compare(password, hashOrPlain);
    if (match) return true;
  } catch (err) {}

  // 4. MD5 hex hash check
  const md5Hex = crypto.createHash('md5').update(password).digest('hex');
  if (md5Hex.toLowerCase() === hashOrPlain.toLowerCase()) return true;

  // 5. SHA-256 hex hash check
  const sha256Hex = crypto.createHash('sha256').update(password).digest('hex');
  if (sha256Hex.toLowerCase() === hashOrPlain.toLowerCase()) return true;

  // 6. Direct equality check
  if (password === hashOrPlain) return true;

  return false;
}

/**
 * POST /api/auth/login
 * Authenticate admin user
 */
export const login = async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    let dbUser = null;

    // 1. Try fetching from Drizzle 'users' table
    try {
      const result = await db.select().from(users).where(sql`LOWER(${users.username}) = LOWER(${username})`).limit(1);
      if (result.length > 0) {
        dbUser = {
          id: result[0].id,
          username: result[0].username,
          passwordHash: result[0].passwordHash,
          role: result[0].role || 'admin',
          accountStatus: result[0].accountStatus || (result[0].role === 'area_manager' ? 'Pending' : 'Active'),
        };
      }
    } catch (err) {
      console.warn('Error querying users table:', err.message);
    }

    // 2. Fallback: check custom "Admin", "admin", or "User" table separately
    if (!dbUser) {
      const candidateTables = ['"Admin"', '"admin"', '"User"'];
      for (const table of candidateTables) {
        try {
          const rawAdmin = await pool.query(
            `SELECT * FROM ${table} WHERE LOWER(username) = LOWER($1) LIMIT 1`,
            [username]
          );
          if (rawAdmin.rows && rawAdmin.rows.length > 0) {
            const adminRow = rawAdmin.rows[0];
            dbUser = {
              id: adminRow.id,
              username: adminRow.username,
              passwordHash: adminRow.password || adminRow.password_hash || '',
              role: 'admin',
              accountStatus: 'Active',
            };
            break;
          }
        } catch (err) {
          // Table may not exist in DB schema, ignore and try next table
        }
      }
    }

    if (!dbUser) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isPasswordMatch = await verifyPassword(password, dbUser.passwordHash);

    if (!isPasswordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check account status for area_manager
    if (dbUser.role === 'area_manager') {
      const statusLower = (dbUser.accountStatus || 'pending').toLowerCase();
      if (statusLower === 'pending') {
        return res.status(403).json({ error: 'Your account is pending admin approval. Please wait for Admin approval.' });
      }
      if (statusLower === 'rejected') {
        return res.status(403).json({ error: 'Your account registration has been rejected by Admin.' });
      }
      if (statusLower !== 'approved' && statusLower !== 'active') {
        return res.status(403).json({ error: 'Your account is not active. Please contact administrator.' });
      }
    }

    const user = {
      id: dbUser.id,
      username: dbUser.username,
      role: dbUser.role,
    };

    // Create JWT token
    const token = jwt.sign(
      {
        sub: user.id,
        username: user.username,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    // Set cookie for browser-based requests
    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: IS_PRODUCTION ? 'None' : 'Lax',
      maxAge: ADMIN_TOKEN_TTL_MS,
      path: '/',
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

/**
 * POST /api/auth/logout
 * Clear admin session
 */
export const logout = (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  res.json({ message: 'Logged out successfully' });
};

/**
 * GET /api/auth/me
 * Get current session info
 */
export const getMe = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ authenticated: false });
  }

  try {
    const userId = req.user.sub;
    const dbUserList = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const dbUser = dbUserList[0];

    let userPhoto = dbUser?.profilePhoto || '';
    if (!userPhoto && dbUser?.pendingProfile) {
      try {
        const parsedPending = typeof dbUser.pendingProfile === 'string' ? JSON.parse(dbUser.pendingProfile) : dbUser.pendingProfile;
        if (parsedPending?.profilePhoto) userPhoto = parsedPending.profilePhoto;
      } catch {}
    }

    res.json({
      authenticated: true,
      user: {
        id: req.user.sub,
        username: req.user.username,
        role: req.user.role,
        fullName: dbUser?.fullName || '',
        email: dbUser?.email || '',
        mobileNumber: dbUser?.mobileNumber || '',
        gender: dbUser?.gender || 'Male',
        dob: dbUser?.dob || '',
        profilePhoto: userPhoto,
        state: dbUser?.state || '',
        district: dbUser?.district || '',
        cityTaluk: dbUser?.cityTaluk || '',
        assignedArea: dbUser?.assignedArea || '',
        employeeId: dbUser?.employeeId || '',
        designation: dbUser?.designation || 'Area Manager',
        joiningDate: dbUser?.joiningDate || '',
        accountStatus: dbUser?.accountStatus || 'Active',
        officeAddress: dbUser?.officeAddress || '',
        pendingProfile: dbUser?.pendingProfile || null,
      },
    });
  } catch (error) {
    res.json({
      authenticated: true,
      user: {
        id: req.user.sub,
        username: req.user.username,
        role: req.user.role,
      },
    });
  }
};

/**
 * GET /api/auth/check
 * Simple health check for auth token
 */
export const checkAuth = (req, res) => {
  if (!req.user) {
    return res.status(401).json({ authenticated: false });
  }
  res.json({ authenticated: true, role: req.user.role });
};

/**
 * POST /api/auth/register
 * Register area_manager (or generic user) with full details
 */
export const register = async (req, res) => {
  try {
    const {
      username: rawUsername,
      password,
      role: requestedRole,
      fullName,
      email,
      mobileNumber,
      gender,
      dob,
      profilePhoto,
      state,
      district,
      cityTaluk,
      assignedArea,
      employeeId: customEmpId,
      designation,
      joiningDate,
      accountStatus,
      officeAddress,
    } = req.body || {};

    const username = String(rawUsername || email || '').trim();
    const pass = String(password || '');

    if (!username || !pass) {
      return res.status(400).json({ error: 'Username (or email) and password are required' });
    }

    if (pass.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters long' });
    }

    // Check if user exists
    const existing = await db.select().from(users).where(sql`LOWER(${users.username}) = LOWER(${username})`).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Username or Email is already registered' });
    }

    const hashedPassword = await bcrypt.hash(pass, 10);
    const role = (requestedRole === 'admin') ? 'admin' : 'area_manager';
    const employeeId = customEmpId || `AM-${Math.floor(100000 + Math.random() * 900000)}`;

    const [newUser] = await db.insert(users).values({
      username,
      passwordHash: hashedPassword,
      role,
      fullName: fullName || '',
      email: email || username,
      mobileNumber: mobileNumber || '',
      gender: gender || 'Male',
      dob: dob || '',
      profilePhoto: profilePhoto || '',
      state: state || '',
      district: district || '',
      cityTaluk: cityTaluk || '',
      assignedArea: assignedArea || '',
      employeeId,
      designation: designation || 'Area Manager',
      joiningDate: joiningDate || new Date().toISOString().split('T')[0],
      accountStatus: accountStatus || 'Pending',
      officeAddress: officeAddress || '',
    }).returning();

    const token = jwt.sign(
      {
        sub: newUser.id,
        username: newUser.username,
        role: newUser.role,
      },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: IS_PRODUCTION ? 'None' : 'Lax',
      maxAge: ADMIN_TOKEN_TTL_MS,
      path: '/',
    });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
        fullName: newUser.fullName,
        email: newUser.email,
        mobileNumber: newUser.mobileNumber,
        gender: newUser.gender,
        dob: newUser.dob,
        profilePhoto: newUser.profilePhoto,
        state: newUser.state,
        district: newUser.district,
        cityTaluk: newUser.cityTaluk,
        assignedArea: newUser.assignedArea,
        employeeId: newUser.employeeId,
        designation: newUser.designation,
        joiningDate: newUser.joiningDate,
        accountStatus: newUser.accountStatus,
        officeAddress: newUser.officeAddress,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register account: ' + error.message });
  }
};

/**
 * PUT /api/auth/profile
 * Update full profile details
 */
export const updateProfile = async (req, res) => {
  try {
    if (!req.user || !req.user.sub) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const userId = req.user.sub;
    const {
      username,
      currentPassword,
      newPassword,
      fullName,
      email,
      mobileNumber,
      gender,
      dob,
      profilePhoto,
      state,
      district,
      cityTaluk,
      assignedArea,
      designation,
      officeAddress,
    } = req.body || {};

    const existingUsers = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existingUsers.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userObj = existingUsers[0];

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to change password' });
      }
      const match = await verifyPassword(currentPassword, userObj.passwordHash);
      if (!match) {
        return res.status(400).json({ error: 'Incorrect current password' });
      }
    }

    const isAreaManager = userObj.role === 'area_manager';
    const directFields = {};
    const pendingData = {};

    const cleanStr = (val) => (val || '').toString().trim();

    const checkAndAssign = (fieldKey, newVal) => {
      if (newVal === undefined) return;
      if (isAreaManager) {
        if (cleanStr(newVal) !== cleanStr(userObj[fieldKey])) {
          pendingData[fieldKey] = newVal;
        }
      } else {
        directFields[fieldKey] = newVal;
      }
    };

    if (username && username.trim() !== '') directFields.username = username.trim();
    if (newPassword && newPassword.trim() !== '') directFields.passwordHash = await bcrypt.hash(newPassword, 10);

    if (profilePhoto !== undefined) {
      directFields.profilePhoto = profilePhoto;
    }

    checkAndAssign('fullName', fullName);
    checkAndAssign('email', email);
    checkAndAssign('mobileNumber', mobileNumber);
    checkAndAssign('gender', gender);
    checkAndAssign('dob', dob);
    checkAndAssign('state', state);
    checkAndAssign('district', district);
    checkAndAssign('cityTaluk', cityTaluk);
    checkAndAssign('assignedArea', assignedArea);
    checkAndAssign('officeAddress', officeAddress);

    if (isAreaManager && Object.keys(pendingData).length > 0) {
      directFields.pendingProfile = JSON.stringify(pendingData);
    }

    if (Object.keys(directFields).length === 0 && Object.keys(pendingData).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const [updatedUser] = await db.update(users)
      .set(directFields)
      .where(eq(users.id, userId))
      .returning();

    const token = jwt.sign(
      {
        sub: updatedUser.id,
        username: updatedUser.username,
        role: updatedUser.role,
      },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: IS_PRODUCTION ? 'None' : 'Lax',
      maxAge: ADMIN_TOKEN_TTL_MS,
      path: '/',
    });

    res.json({
      message: isAreaManager && Object.keys(pendingData).length > 0 
        ? 'Profile updates submitted for Administrator approval' 
        : 'Profile updated successfully',
      pendingApproval: isAreaManager && Object.keys(pendingData).length > 0,
      token,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        role: updatedUser.role,
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        mobileNumber: updatedUser.mobileNumber,
        gender: updatedUser.gender,
        dob: updatedUser.dob,
        profilePhoto: updatedUser.profilePhoto,
        state: updatedUser.state,
        district: updatedUser.district,
        cityTaluk: updatedUser.cityTaluk,
        assignedArea: updatedUser.assignedArea,
        employeeId: updatedUser.employeeId,
        designation: updatedUser.designation,
        joiningDate: updatedUser.joiningDate,
        accountStatus: updatedUser.accountStatus,
        officeAddress: updatedUser.officeAddress,
        pendingProfile: updatedUser.pendingProfile,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile: ' + error.message });
  }
};

/**
 * GET /api/admin/area-managers
 * Fetch all registered Area Managers
 */
export const getAreaManagers = async (req, res) => {
  try {
    const list = await db.select().from(users).where(eq(users.role, 'area_manager'));
    const allArticles = await db.select().from(articles).orderBy(desc(articles.createdAt));

    const formatted = list.map((u) => {
      const uName = (u.fullName || '').toLowerCase();
      const uUser = (u.username || '').toLowerCase();
      const uEmail = (u.email || '').toLowerCase();

      const userArticles = allArticles.filter((art) => {
        if (!art.author) return false;
        const authorLower = art.author.toLowerCase().trim();
        const matchesDirect = (
          (uName && uName.length >= 2 && authorLower.includes(uName)) ||
          (uUser && uUser.length >= 2 && authorLower.includes(uUser)) ||
          (uEmail && uEmail.length >= 2 && authorLower.includes(uEmail))
        );
        if (matchesDirect) return true;
        if (list.length === 1 && !authorLower.includes('admin') && !authorLower.includes('editorial team')) {
          return true;
        }
        return false;
      }).map((art) => ({
        id: art.id,
        slug: art.slug,
        title: art.title,
        summary: art.summary,
        imageUrl: art.imageUrl,
        date: art.date,
        views: art.views,
        isFeatured: art.isFeatured,
        isBreaking: art.isBreaking,
        author: art.author,
      }));

      return {
        id: u.id,
        username: u.username,
        role: u.role,
        fullName: u.fullName || '',
        email: u.email || u.username,
        mobileNumber: u.mobileNumber || '',
        gender: u.gender || 'Male',
        dob: u.dob || '',
        profilePhoto: u.profilePhoto || (() => {
          if (!u.pendingProfile) return '';
          try {
            const parsed = typeof u.pendingProfile === 'string' ? JSON.parse(u.pendingProfile) : u.pendingProfile;
            return parsed?.profilePhoto || '';
          } catch {
            return '';
          }
        })(),
        state: u.state || '',
        district: u.district || '',
        cityTaluk: u.cityTaluk || '',
        assignedArea: u.assignedArea || '',
        employeeId: u.employeeId || '',
        designation: u.designation || 'Area Manager',
        joiningDate: u.joiningDate || '',
        accountStatus: u.accountStatus || 'pending',
        officeAddress: u.officeAddress || '',
        pendingProfile: u.pendingProfile || null,
        createdAt: u.createdAt,
        publishedCount: userArticles.length,
        publishedArticles: userArticles,
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error('Fetch area managers error:', error);
    res.status(500).json({ error: 'Failed to fetch area managers: ' + error.message });
  }
};

/**
 * PATCH /api/admin/area-managers/:id/status
 * Update Area Manager approval status (Active, Pending, Disabled)
 */
export const updateAreaManagerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { accountStatus } = req.body || {};

    const allowedStatuses = ['active', 'inactive', 'approved', 'pending', 'rejected', 'disabled'];
    const formattedStatus = (accountStatus || '').toLowerCase();
    
    if (!accountStatus || !allowedStatuses.some(s => s.toLowerCase() === formattedStatus)) {
      return res.status(400).json({ error: 'Valid status (active, inactive, approved, pending, rejected) is required' });
    }

    const [updated] = await db.update(users)
      .set({ accountStatus: formattedStatus })
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Area Manager not found' });
    }

    res.json({
      message: `Area Manager status updated to ${accountStatus}`,
      user: updated,
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status: ' + error.message });
  }
};

/**
 * PATCH /api/admin/area-managers/:id/approve-profile
 * Approve pending profile changes submitted by an Area Manager
 */
export const approveAreaManagerProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const [userRecord] = await db.select().from(users).where(eq(users.id, id)).limit(1);

    if (!userRecord) {
      return res.status(404).json({ error: 'Area Manager not found' });
    }

    if (!userRecord.pendingProfile) {
      return res.status(400).json({ error: 'No pending profile edits to approve' });
    }

    let pendingData = {};
    try {
      pendingData = JSON.parse(userRecord.pendingProfile);
    } catch {
      return res.status(400).json({ error: 'Invalid pending profile payload' });
    }

    const updateFields = {
      pendingProfile: null,
      ...pendingData,
    };

    const [updated] = await db.update(users)
      .set(updateFields)
      .where(eq(users.id, id))
      .returning();

    res.json({
      message: 'Pending profile edits approved successfully',
      user: updated,
    });
  } catch (error) {
    console.error('Approve profile error:', error);
    res.status(500).json({ error: 'Failed to approve profile edits: ' + error.message });
  }
};

/**
 * DELETE /api/admin/area-managers/:id/pending-profile
 * Reject pending profile changes submitted by an Area Manager
 */
export const rejectAreaManagerProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await db.update(users)
      .set({ pendingProfile: null })
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Area Manager not found' });
    }

    res.json({ message: 'Pending profile edits rejected successfully' });
  } catch (error) {
    console.error('Reject profile error:', error);
    res.status(500).json({ error: 'Failed to reject profile edits: ' + error.message });
  }
};

/**
 * DELETE /api/admin/area-managers/:id
 * Delete Area Manager account
 */
export const deleteAreaManager = async (req, res) => {
  try {
    const { id } = req.params;
    const [deleted] = await db.delete(users).where(eq(users.id, id)).returning();

    if (!deleted) {
      return res.status(404).json({ error: 'Area Manager not found' });
    }

    res.json({ message: 'Area Manager account deleted successfully' });
  } catch (error) {
    console.error('Delete area manager error:', error);
    res.status(500).json({ error: 'Failed to delete account: ' + error.message });
  }
};



