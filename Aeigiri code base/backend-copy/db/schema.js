import { pgTable, uuid, varchar, text, integer, boolean, timestamp, primaryKey, pgEnum } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const userRoleEnum = pgEnum('user_role', ['admin', 'area_manager', 'editor', 'viewer']);
export const adTypeEnum = pgEnum('ad_type', ['image', 'text', 'html']);
export const adLabelEnum = pgEnum('ad_label', ['Advertisement', 'Sponsored', 'Recommended']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: varchar('username', { length: 255 }).unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  role: userRoleEnum('role').default('admin').notNull(),
  fullName: text('full_name'),
  email: text('email'),
  mobileNumber: text('mobile_number'),
  gender: text('gender'),
  dob: text('dob'),
  profilePhoto: text('profile_photo'),
  state: text('state'),
  district: text('district'),
  cityTaluk: text('city_taluk'),
  assignedArea: text('assigned_area'),
  employeeId: text('employee_id'),
  designation: text('designation'),
  joiningDate: text('joining_date'),
  accountStatus: text('account_status'),
  officeAddress: text('office_address'),
  pendingProfile: text('pending_profile'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 255 }).unique().notNull(),
  localName: varchar('local_name', { length: 255 }),
  englishName: varchar('english_name', { length: 255 }),
  color: varchar('color', { length: 10 }),
  priority: integer('priority'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').unique().notNull(),
  title: text('title').notNull(),
  summary: text('summary'),
  content: text('content'),
  imageUrl: text('image_url'),
  thumbnailUrl: text('thumbnail_url'),
  date: timestamp('date').defaultNow().notNull(),
  author: text('author').default('Admin'),
  createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
  readTime: integer('read_time').default(5),
  views: integer('views').default(0),
  tags: text('tags'), 
  isFeatured: boolean('is_featured').default(false),
  isBreaking: boolean('is_breaking').default(false),
  blocks: text('blocks'), 
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const articleCategories = pgTable('article_categories', {
  articleId: uuid('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.articleId, t.categoryId] }),
}));

export const advertisements = pgTable('advertisements', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').unique().notNull(),
  title: text('title').notNull(),
  type: adTypeEnum('type').notNull(),
  imageUrl: text('image_url').default(''),
  htmlContent: text('html_content').default(''),
  description: text('description').default(''),
  link: text('link').default(''),
  position: text('position').array().notNull().default(sql`ARRAY['content']::TEXT[]`),
  size: text('size').array().notNull().default(sql`ARRAY['medium']::TEXT[]`),
  isActive: boolean('is_active').default(true).notNull(),
  startDate: timestamp('start_date').defaultNow().notNull(),
  endDate: timestamp('end_date').defaultNow().notNull(),
  targetCategories: text('target_categories').array().notNull().default(sql`ARRAY[]::TEXT[]`),
  adLabel: adLabelEnum('ad_label').default('Advertisement').notNull(),
  priority: integer('priority').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
