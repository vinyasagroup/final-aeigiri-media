export const KARNATAKA_DISTRICTS_MAP = {
  "Bengaluru Urban": ["Bengaluru North", "Bengaluru South", "Bengaluru East", "Anekal", "Yelahanka"],
  "Bengaluru Rural": ["Doddaballapura", "Devanahalli", "Hosakote", "Nelamangala"],
  "Dakshina Kannada (Mangaluru)": ["Mangaluru", "Bantwal", "Puttur", "Belthangady", "Sullia", "Moodabidri", "Kadaba"],
  "Mysuru": ["Mysuru City", "Nanjangud", "Hunsur", "T. Narasipura", "K.R. Nagar", "Periyapatna", "H.D. Kote"],
  "Belagavi": ["Belagavi City", "Gokak", "Chikkodi", "Bailhongal", "Athani", "Khanapur", "Ramdurg", "Sankeshwar"],
  "Udupi": ["Udupi", "Kundapura", "Karkala", "Kaup", "Byndoor", "Brahmavar"],
  "Shivamogga": ["Shivamogga City", "Bhadravathi", "Sagara", "Shikaripura", "Soraba", "Tirthahalli", "Hosanagara"],
  "Tumakuru": ["Tumakuru City", "Tiptur", "Sira", "Gubbi", "Kunigal", "Madhugiri", "Pavagada", "Chikkanayakanahalli"],
  "Hubballi-Dharwad": ["Hubballi", "Dharwad", "Kalghatgi", "Kundgol", "Navalgund"],
  "Kalaburagi": ["Kalaburagi City", "Sedam", "Aland", "Chincholi", "Afzalpur", "Jevargi"],
  "Davanagere": ["Davanagere City", "Harihar", "Honnali", "Channagiri", "Jagalur"],
  "Ballari": ["Ballari City", "Kampli", "Siruguppa", "Sandur", "Kurugodu"],
  "Vijayanagara": ["Hosapete", "Hampi", "Kudligi", "Hagaribommanahalli", "Harapanahalli"],
  "Hassan": ["Hassan City", "Arsikere", "Channarayapatna", "Holenarasipura", "Sakleshpur", "Belur", "Alur"],
  "Mandya": ["Mandya City", "Maddur", "Srirangapatna", "Malavalli", "Pandavapura", "Nagamangala", "K.R. Pet"],
  "Kolar": ["Kolar City", "Bangarapet", "Malur", "Mulbagal", "Srinivasapur"],
  "Chikkamagaluru": ["Chikkamagaluru City", "Tarikere", "Kadur", "Koppa", "Mudigere", "Sringeri"],
  "Kodagu": ["Madikeri", "Virajpet", "Somwarpet", "Kushalnagar"],
  "Raichur": ["Raichur City", "Sindhanur", "Manvi", "Devadurga", "Lingasugur"],
  "Vijayapura": ["Vijayapura City", "Indi", "Muddebihal", "Sindagi", "Basavana Bagewadi"],
  "Uttara Kannada": ["Karwar", "Sirsi", "Bhatkal", "Kumta", "Honnavar", "Dandeli", "Ankola", "Haliyal"],
  "Chitradurga": ["Chitradurga City", "Challakere", "Hiriyur", "Holalkere", "Hosadurga"],
  "Bagalkote": ["Bagalkote City", "Badami", "Ilkal", "Jamkhandi", "Mudhol", "Guledgudda"],
  "Bidar": ["Bidar City", "Basavakalyan", "Bhalki", "Humnabad", "Aurad"],
  "Chikkaballapura": ["Chikkaballapura City", "Gauribidanur", "Chintamani", "Sidlaghatta", "Bagepalli"],
  "Ramanagara": ["Ramanagara City", "Channapatna", "Kanakapura", "Magadi"],
  "Gadag": ["Gadag-Betageri", "Nargund", "Ron", "Shirhatti", "Mundargi"],
  "Haveri": ["Haveri City", "Ranebennur", "Byadgi", "Hangal", "Shiggaon"],
  "Koppal": ["Koppal City", "Gangavathi", "Kushtagi", "Yelbarga"],
  "Yadgir": ["Yadgir City", "Shahapur", "Shorapur", "Gurmatkal"],
  "Other": ["Other City / Taluk"]
};

export const DEFAULT_OTHER_DISTRICTS = ["Central District", "North District", "South District", "East District", "West District", "Other"];
export const DEFAULT_OTHER_CITIES = ["Central Zone", "North Zone", "South Zone", "East Zone", "West Zone", "Other"];

export const STATES_LIST = [
  "Karnataka",
  "Maharashtra",
  "Tamil Nadu",
  "Kerala",
  "Andhra Pradesh",
  "Telangana",
  "Other State"
];

export const getDistrictsForState = (stateName) => {
  if (stateName === "Karnataka") {
    return Object.keys(KARNATAKA_DISTRICTS_MAP);
  }
  return DEFAULT_OTHER_DISTRICTS;
};

export const getCitiesForDistrict = (stateName, districtName) => {
  if (stateName === "Karnataka" && KARNATAKA_DISTRICTS_MAP[districtName]) {
    return KARNATAKA_DISTRICTS_MAP[districtName];
  }
  return DEFAULT_OTHER_CITIES;
};
