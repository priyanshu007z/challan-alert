// ============================================================
// Challan Spot Database - Varanasi & Neighboring Districts
// Sources: ITMS data, Smart City reports, Mappls listings,
//          News reports, community reports
// ============================================================

const CHALLAN_CATEGORIES = {
  SPEED_CAMERA: {
    id: 'speed_camera',
    label: 'Speed Camera',
    icon: 'fa-video',
    color: '#e53935',
    description: 'Fixed speed detection cameras'
  },
  RED_LIGHT_CAMERA: {
    id: 'red_light_camera',
    label: 'Red Light Camera',
    icon: 'fa-traffic-light',
    color: '#ff6d00',
    description: 'Red light violation detection cameras'
  },
  POLICE_CHECKPOINT: {
    id: 'police_checkpoint',
    label: 'Police Checkpoint',
    icon: 'fa-shield-halved',
    color: '#1565c0',
    description: 'Traffic police checking posts'
  },
  ITMS_CAMERA: {
    id: 'itms_camera',
    label: 'ITMS Camera',
    icon: 'fa-eye',
    color: '#7b1fa2',
    description: 'Integrated Traffic Management System cameras'
  },
  ANPR_CAMERA: {
    id: 'anpr_camera',
    label: 'ANPR Camera',
    icon: 'fa-camera',
    color: '#00897b',
    description: 'Automatic Number Plate Recognition cameras'
  },
  MOBILE_PATROL: {
    id: 'mobile_patrol',
    label: 'Mobile Patrol Zone',
    icon: 'fa-motorcycle',
    color: '#f9a825',
    description: 'Frequent mobile patrol / random checking zones'
  },
  COMMUNITY_REPORTED: {
    id: 'community_reported',
    label: 'Community Reported',
    icon: 'fa-users',
    color: '#6d4c41',
    description: 'Reported by local community members'
  }
};

const DISTRICTS = {
  VARANASI: { id: 'varanasi', label: 'Varanasi', center: [25.3176, 83.0056] },
  CHANDAULI: { id: 'chandauli', label: 'Chandauli', center: [25.2583, 83.2683] },
  JAUNPUR: { id: 'jaunpur', label: 'Jaunpur', center: [25.7464, 82.6836] },
  MIRZAPUR: { id: 'mirzapur', label: 'Mirzapur', center: [25.1500, 82.5800] },
  SONBHADRA: { id: 'sonbhadra', label: 'Sonbhadra', center: [24.6950, 83.0650] },
  BHADOHI: { id: 'bhadohi', label: 'Bhadohi', center: [25.3950, 82.5700] },
  GHAZIPUR: { id: 'ghazipur', label: 'Ghazipur', center: [25.5878, 83.5747] },
  LUCKNOW: { id: 'lucknow', label: 'Lucknow', center: [26.8467, 80.9462] },
  KANPUR: { id: 'kanpur', label: 'Kanpur Nagar', center: [26.4499, 80.3319] },
  PRAYAGRAJ: { id: 'prayagraj', label: 'Prayagraj', center: [25.4358, 81.8463] },
  NOIDA: { id: 'noida', label: 'Gautam Buddha Nagar', center: [28.5355, 77.3910] },
  GHAZIABAD: { id: 'ghaziabad', label: 'Ghaziabad', center: [28.6692, 77.4538] },
  MEERUT: { id: 'meerut', label: 'Meerut', center: [28.9845, 77.7064] },
  AGRA: { id: 'agra', label: 'Agra', center: [27.1767, 78.0081] },
  MATHURA: { id: 'mathura', label: 'Mathura', center: [27.4924, 77.6737] },
  ALIGARH: { id: 'aligarh', label: 'Aligarh', center: [27.8974, 78.0880] },
  SAHARANPUR: { id: 'saharanpur', label: 'Saharanpur', center: [29.9680, 77.5460] },
  MUZAFFARNAGAR: { id: 'muzaffarnagar', label: 'Muzaffarnagar', center: [29.4727, 77.7085] },
  BULANDSHAHR: { id: 'bulandshahr', label: 'Bulandshahr', center: [28.4070, 77.8498] },
  BAREILLY: { id: 'bareilly', label: 'Bareilly', center: [28.3670, 79.4304] },
  MORADABAD: { id: 'moradabad', label: 'Moradabad', center: [28.8386, 78.7733] },
  GORAKHPUR: { id: 'gorakhpur', label: 'Gorakhpur', center: [26.7606, 83.3732] },
  AYODHYA: { id: 'ayodhya', label: 'Ayodhya', center: [26.7922, 82.1998] },
  AZAMGARH: { id: 'azamgarh', label: 'Azamgarh', center: [26.0735, 83.1854] },
  BALLIA: { id: 'ballia', label: 'Ballia', center: [25.7603, 84.1489] },
  DEORIA: { id: 'deoria', label: 'Deoria', center: [26.5024, 83.7791] },
  SULTANPUR: { id: 'sultanpur', label: 'Sultanpur', center: [26.2648, 82.0727] },
  PRATAPGARH: { id: 'pratapgarh', label: 'Pratapgarh', center: [25.8972, 81.9403] },
  JHANSI: { id: 'jhansi', label: 'Jhansi', center: [25.4484, 78.5685] },
  ETAWAH: { id: 'etawah', label: 'Etawah', center: [26.7855, 79.0241] },
  FIROZABAD: { id: 'firozabad', label: 'Firozabad', center: [27.1591, 78.3957] },
  BARABANKI: { id: 'barabanki', label: 'Barabanki', center: [26.9320, 81.1868] },
  SITAPUR: { id: 'sitapur', label: 'Sitapur', center: [27.5705, 80.6821] },
  UNNAO: { id: 'unnao', label: 'Unnao', center: [26.5393, 80.4880] },
  RAE_BARELI: { id: 'rae_bareli', label: 'Rae Bareli', center: [26.2345, 81.2329] },
  FATEHPUR: { id: 'fatehpur', label: 'Fatehpur', center: [25.9304, 80.8139] },
  BASTI: { id: 'basti', label: 'Basti', center: [26.7955, 82.7276] },
  MAU: { id: 'mau', label: 'Mau', center: [25.9417, 83.5616] },
  KUSHINAGAR: { id: 'kushinagar', label: 'Kushinagar', center: [26.7397, 83.8889] },
  MAHARAJGANJ: { id: 'maharajganj', label: 'Maharajganj', center: [27.1245, 83.5597] },
  HARDOI: { id: 'hardoi', label: 'Hardoi', center: [27.3942, 80.1313] },
  SHAHJAHANPUR: { id: 'shahjahanpur', label: 'Shahjahanpur', center: [27.8814, 79.9109] },
  RAMPUR: { id: 'rampur', label: 'Rampur', center: [28.7930, 79.0260] },
  MAINPURI: { id: 'mainpuri', label: 'Mainpuri', center: [27.2348, 79.0245] },
  HATHRAS: { id: 'hathras', label: 'Hathras', center: [27.5963, 78.0519] },
  SAMBHAL: { id: 'sambhal', label: 'Sambhal', center: [28.5839, 78.5696] },
  HAPUR: { id: 'hapur', label: 'Hapur', center: [28.7307, 77.7759] },
  SHAMLI: { id: 'shamli', label: 'Shamli', center: [29.4489, 77.3151] },
  BAGHPAT: { id: 'baghpat', label: 'Baghpat', center: [28.9449, 77.2185] },
  PILIBHIT: { id: 'pilibhit', label: 'Pilibhit', center: [28.6316, 79.8042] },
  BIJNOR: { id: 'bijnor', label: 'Bijnor', center: [29.3724, 78.1365] },
  // --- DELHI ---
  NEW_DELHI: { id: 'new_delhi', label: 'New Delhi', center: [28.6139, 77.2090] },
  SOUTH_DELHI: { id: 'south_delhi', label: 'South Delhi', center: [28.5245, 77.2066] },
  EAST_DELHI: { id: 'east_delhi', label: 'East Delhi', center: [28.6279, 77.2950] },
  WEST_DELHI: { id: 'west_delhi', label: 'West Delhi', center: [28.6517, 77.1027] },
  NORTH_DELHI: { id: 'north_delhi', label: 'North Delhi', center: [28.7041, 77.1025] },
  DWARKA: { id: 'dwarka', label: 'Dwarka', center: [28.5921, 77.0460] },
  ROHINI: { id: 'rohini', label: 'Rohini', center: [28.7495, 77.0565] },
  // --- HARYANA ---
  GURUGRAM: { id: 'gurugram', label: 'Gurugram', center: [28.4595, 77.0266] },
  FARIDABAD: { id: 'faridabad', label: 'Faridabad', center: [28.4089, 77.3178] },
  PANIPAT: { id: 'panipat', label: 'Panipat', center: [29.3909, 76.9635] },
  KARNAL: { id: 'karnal', label: 'Karnal', center: [29.6857, 76.9905] },
  HISAR: { id: 'hisar', label: 'Hisar', center: [29.1492, 75.7217] },
  SONIPAT: { id: 'sonipat', label: 'Sonipat', center: [28.9931, 77.0151] },
  AMBALA: { id: 'ambala', label: 'Ambala', center: [30.3782, 76.7767] },
  ROHTAK: { id: 'rohtak', label: 'Rohtak', center: [28.8955, 76.6066] },
  REWARI: { id: 'rewari', label: 'Rewari', center: [28.1970, 76.6194] },
  // --- RAJASTHAN ---
  JAIPUR: { id: 'jaipur', label: 'Jaipur', center: [26.9124, 75.7873] },
  JODHPUR: { id: 'jodhpur', label: 'Jodhpur', center: [26.2389, 73.0243] },
  UDAIPUR: { id: 'udaipur', label: 'Udaipur', center: [24.5854, 73.7125] },
  KOTA: { id: 'kota', label: 'Kota', center: [25.2138, 75.8648] },
  AJMER: { id: 'ajmer', label: 'Ajmer', center: [26.4499, 74.6399] },
  BIKANER: { id: 'bikaner', label: 'Bikaner', center: [28.0229, 73.3119] },
  ALWAR: { id: 'alwar', label: 'Alwar', center: [27.5530, 76.6346] },
  SIKAR: { id: 'sikar', label: 'Sikar', center: [27.6094, 75.1399] },
  BHILWARA: { id: 'bhilwara', label: 'Bhilwara', center: [25.3407, 74.6313] },
  // --- MAHARASHTRA ---
  MUMBAI: { id: 'mumbai', label: 'Mumbai', center: [19.0760, 72.8777] },
  PUNE: { id: 'pune', label: 'Pune', center: [18.5204, 73.8567] },
  NAGPUR: { id: 'nagpur', label: 'Nagpur', center: [21.1458, 79.0882] },
  NASHIK: { id: 'nashik', label: 'Nashik', center: [20.0063, 73.7900] },
  THANE: { id: 'thane', label: 'Thane', center: [19.2183, 72.9781] },
  AURANGABAD: { id: 'aurangabad', label: 'Aurangabad', center: [19.8762, 75.3433] },
  SOLAPUR: { id: 'solapur', label: 'Solapur', center: [17.6599, 75.9064] },
  KOLHAPUR: { id: 'kolhapur', label: 'Kolhapur', center: [16.7050, 74.2433] },
  NAVI_MUMBAI: { id: 'navi_mumbai', label: 'Navi Mumbai', center: [19.0330, 73.0297] },
  // --- KARNATAKA ---
  BANGALORE: { id: 'bangalore', label: 'Bangalore', center: [12.9716, 77.5946] },
  MYSORE: { id: 'mysore', label: 'Mysore', center: [12.2958, 76.6394] },
  HUBLI: { id: 'hubli', label: 'Hubli', center: [15.3647, 75.1240] },
  MANGALORE: { id: 'mangalore', label: 'Mangalore', center: [12.9141, 74.8560] },
  BELGAUM: { id: 'belgaum', label: 'Belgaum', center: [15.8497, 74.4977] },
  DHARWAD: { id: 'dharwad', label: 'Dharwad', center: [15.4589, 75.0078] },
  SHIMOGA: { id: 'shimoga', label: 'Shimoga', center: [13.9299, 75.5681] },
  // --- TAMIL NADU ---
  CHENNAI: { id: 'chennai', label: 'Chennai', center: [13.0827, 80.2707] },
  COIMBATORE: { id: 'coimbatore', label: 'Coimbatore', center: [11.0168, 76.9558] },
  MADURAI: { id: 'madurai', label: 'Madurai', center: [9.9252, 78.1198] },
  SALEM: { id: 'salem', label: 'Salem', center: [11.6643, 78.1460] },
  TIRUCHIRAPPALLI: { id: 'tiruchirappalli', label: 'Tiruchirappalli', center: [10.7905, 78.7047] },
  ERODE: { id: 'erode', label: 'Erode', center: [11.3410, 77.7172] },
  TIRUNELVELI: { id: 'tirunelveli', label: 'Tirunelveli', center: [8.7139, 77.7567] },
  VELLORE: { id: 'vellore', label: 'Vellore', center: [12.9165, 79.1325] },
  // --- TELANGANA ---
  HYDERABAD: { id: 'hyderabad', label: 'Hyderabad', center: [17.3850, 78.4867] },
  WARANGAL: { id: 'warangal', label: 'Warangal', center: [17.9784, 79.5941] },
  NIZAMABAD: { id: 'nizamabad', label: 'Nizamabad', center: [18.6725, 78.0941] },
  KARIMNAGAR: { id: 'karimnagar', label: 'Karimnagar', center: [18.4386, 79.1288] },
  KHAMMAM: { id: 'khammam', label: 'Khammam', center: [17.2473, 80.1514] },
  SECUNDERABAD: { id: 'secunderabad', label: 'Secunderabad', center: [17.4399, 78.4983] },
  // --- GUJARAT ---
  AHMEDABAD: { id: 'ahmedabad', label: 'Ahmedabad', center: [23.0225, 72.5714] },
  SURAT: { id: 'surat', label: 'Surat', center: [21.1702, 72.8311] },
  VADODARA: { id: 'vadodara', label: 'Vadodara', center: [22.3072, 73.1812] },
  RAJKOT: { id: 'rajkot', label: 'Rajkot', center: [22.3039, 70.8022] },
  GANDHINAGAR: { id: 'gandhinagar', label: 'Gandhinagar', center: [23.2156, 72.6369] },
  BHAVNAGAR: { id: 'bhavnagar', label: 'Bhavnagar', center: [21.7645, 72.1519] },
  JAMNAGAR: { id: 'jamnagar', label: 'Jamnagar', center: [22.4707, 70.0577] },
  // --- MADHYA PRADESH ---
  BHOPAL: { id: 'bhopal', label: 'Bhopal', center: [23.2599, 77.4126] },
  INDORE: { id: 'indore', label: 'Indore', center: [22.7196, 75.8577] },
  JABALPUR: { id: 'jabalpur', label: 'Jabalpur', center: [23.1815, 79.9864] },
  GWALIOR: { id: 'gwalior', label: 'Gwalior', center: [26.2183, 78.1828] },
  UJJAIN: { id: 'ujjain', label: 'Ujjain', center: [23.1765, 75.7885] },
  SAGAR: { id: 'sagar', label: 'Sagar', center: [23.8388, 78.7378] },
  REWA: { id: 'rewa', label: 'Rewa', center: [24.5373, 81.3042] },
  // --- WEST BENGAL ---
  KOLKATA: { id: 'kolkata', label: 'Kolkata', center: [22.5726, 88.3639] },
  HOWRAH: { id: 'howrah', label: 'Howrah', center: [22.5958, 88.2636] },
  DURGAPUR: { id: 'durgapur', label: 'Durgapur', center: [23.5204, 87.3119] },
  SILIGURI: { id: 'siliguri', label: 'Siliguri', center: [26.7271, 88.3953] },
  ASANSOL: { id: 'asansol', label: 'Asansol', center: [23.6888, 86.9661] },
  KHARAGPUR: { id: 'kharagpur', label: 'Kharagpur', center: [22.3460, 87.2320] },
  // --- BIHAR ---
  PATNA: { id: 'patna', label: 'Patna', center: [25.6093, 85.1376] },
  GAYA: { id: 'gaya', label: 'Gaya', center: [24.7955, 84.9994] },
  MUZAFFARPUR: { id: 'muzaffarpur', label: 'Muzaffarpur', center: [26.1209, 85.3647] },
  BHAGALPUR: { id: 'bhagalpur', label: 'Bhagalpur', center: [25.2425, 86.9842] },
  DARBHANGA: { id: 'darbhanga', label: 'Darbhanga', center: [26.1542, 85.8918] },
  PURNIA: { id: 'purnia', label: 'Purnia', center: [25.7771, 87.4753] },
  // --- PUNJAB ---
  CHANDIGARH: { id: 'chandigarh', label: 'Chandigarh', center: [30.7333, 76.7794] },
  LUDHIANA: { id: 'ludhiana', label: 'Ludhiana', center: [30.9010, 75.8573] },
  AMRITSAR: { id: 'amritsar', label: 'Amritsar', center: [31.6340, 74.8723] },
  JALANDHAR: { id: 'jalandhar', label: 'Jalandhar', center: [31.3260, 75.5762] },
  PATIALA: { id: 'patiala', label: 'Patiala', center: [30.3398, 76.3869] },
  BATHINDA: { id: 'bathinda', label: 'Bathinda', center: [30.2110, 74.9455] },
  MOHALI: { id: 'mohali', label: 'Mohali', center: [30.7046, 76.7179] },
  // --- UTTARAKHAND ---
  DEHRADUN: { id: 'dehradun', label: 'Dehradun', center: [30.3165, 78.0322] },
  HARIDWAR: { id: 'haridwar', label: 'Haridwar', center: [29.9457, 78.1642] },
  RISHIKESH: { id: 'rishikesh', label: 'Rishikesh', center: [30.0869, 78.2676] },
  HALDWANI: { id: 'haldwani', label: 'Haldwani', center: [29.2183, 79.5130] },
  ROORKEE: { id: 'roorkee', label: 'Roorkee', center: [29.8543, 77.8880] },
  RUDRAPUR: { id: 'rudrapur', label: 'Rudrapur', center: [28.9740, 79.3960] },
  // --- JHARKHAND ---
  RANCHI: { id: 'ranchi', label: 'Ranchi', center: [23.3441, 85.3096] },
  JAMSHEDPUR: { id: 'jamshedpur', label: 'Jamshedpur', center: [22.8046, 86.2029] },
  DHANBAD: { id: 'dhanbad', label: 'Dhanbad', center: [23.7957, 86.4304] },
  BOKARO: { id: 'bokaro', label: 'Bokaro', center: [23.6693, 86.1511] },
  HAZARIBAGH: { id: 'hazaribagh', label: 'Hazaribagh', center: [23.9966, 85.3637] },
  // --- CHHATTISGARH ---
  RAIPUR: { id: 'raipur', label: 'Raipur', center: [21.2514, 81.6296] },
  BILASPUR: { id: 'bilaspur', label: 'Bilaspur', center: [22.0797, 82.1409] },
  DURG: { id: 'durg', label: 'Durg', center: [21.1904, 81.2849] },
  BHILAI: { id: 'bhilai', label: 'Bhilai', center: [21.2094, 81.3784] },
  KORBA: { id: 'korba', label: 'Korba', center: [22.3595, 82.7501] },
  // --- ODISHA ---
  BHUBANESWAR: { id: 'bhubaneswar', label: 'Bhubaneswar', center: [20.2961, 85.8245] },
  CUTTACK: { id: 'cuttack', label: 'Cuttack', center: [20.4625, 85.8830] },
  ROURKELA: { id: 'rourkela', label: 'Rourkela', center: [22.2604, 84.8536] },
  BERHAMPUR: { id: 'berhampur', label: 'Berhampur', center: [19.3150, 84.7941] },
  SAMBALPUR: { id: 'sambalpur', label: 'Sambalpur', center: [21.4669, 83.9812] },
  // --- KERALA ---
  KOCHI: { id: 'kochi', label: 'Kochi', center: [9.9312, 76.2673] },
  THIRUVANANTHAPURAM: { id: 'thiruvananthapuram', label: 'Thiruvananthapuram', center: [8.5241, 76.9366] },
  KOZHIKODE: { id: 'kozhikode', label: 'Kozhikode', center: [11.2588, 75.7804] },
  THRISSUR: { id: 'thrissur', label: 'Thrissur', center: [10.5276, 76.2144] },
  KOLLAM: { id: 'kollam', label: 'Kollam', center: [8.8932, 76.6141] },
  // --- ANDHRA PRADESH ---
  VISAKHAPATNAM: { id: 'visakhapatnam', label: 'Visakhapatnam', center: [17.6868, 83.2185] },
  VIJAYAWADA: { id: 'vijayawada', label: 'Vijayawada', center: [16.5062, 80.6480] },
  TIRUPATI: { id: 'tirupati', label: 'Tirupati', center: [13.6288, 79.4192] },
  GUNTUR: { id: 'guntur', label: 'Guntur', center: [16.3067, 80.4365] },
  NELLORE: { id: 'nellore', label: 'Nellore', center: [14.4426, 79.9865] },
  KAKINADA: { id: 'kakinada', label: 'Kakinada', center: [16.9891, 82.2475] },
  // --- ASSAM ---
  GUWAHATI: { id: 'guwahati', label: 'Guwahati', center: [26.1445, 91.7362] },
  DIBRUGARH: { id: 'dibrugarh', label: 'Dibrugarh', center: [27.4728, 94.9120] },
  SILCHAR: { id: 'silchar', label: 'Silchar', center: [24.8333, 92.7789] },
  JORHAT: { id: 'jorhat', label: 'Jorhat', center: [26.7509, 94.2037] },
  // --- GOA ---
  PANAJI: { id: 'panaji', label: 'Panaji', center: [15.4909, 73.8278] },
  MARGAO: { id: 'margao', label: 'Margao', center: [15.2832, 73.9862] },
  VASCO: { id: 'vasco', label: 'Vasco da Gama', center: [15.3982, 73.8113] },
  MAPUSA: { id: 'mapusa', label: 'Mapusa', center: [15.5922, 73.8089] },
  // --- JAMMU & KASHMIR ---
  SRINAGAR: { id: 'srinagar', label: 'Srinagar', center: [34.0837, 74.7973] },
  JAMMU: { id: 'jammu', label: 'Jammu', center: [32.7266, 74.8570] },
  // --- HIMACHAL PRADESH ---
  SHIMLA: { id: 'shimla', label: 'Shimla', center: [31.1048, 77.1734] },
  MANALI: { id: 'manali', label: 'Manali', center: [32.2396, 77.1887] },
  DHARAMSHALA: { id: 'dharamshala', label: 'Dharamshala', center: [32.2190, 76.3234] },
  MANDI: { id: 'mandi', label: 'Mandi', center: [31.7088, 76.9320] }
};

const CHALLAN_SPOTS = [
  // ============================================================
  // VARANASI CITY - ITMS & SMART CITY CAMERA INTERSECTIONS
  // ============================================================
  {
    id: 'vns-001',
    name: 'Godowlia Chowk',
    lat: 25.3109,
    lng: 83.0097,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Major intersection with ITMS cameras. Helmet, signal violation, and no-entry monitoring. One of the busiest crossings in old Varanasi.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'No Entry'],
    activeHours: '24/7',
    source: 'Smart City ITMS / News Reports',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'vns-002',
    name: 'Sigra Crossing (ICCC)',
    lat: 25.3190,
    lng: 82.9918,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Kashi Integrated Command & Control Centre is located here. Heaviest camera density in the city. 108 ANPR + surveillance cameras monitored from this hub.',
    violations: ['All Violations', 'Speed', 'Helmet', 'Red Light'],
    activeHours: '24/7',
    source: 'Official - ICCC Hub',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-003',
    name: 'Maidagin Crossing',
    lat: 25.3170,
    lng: 83.0127,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'High-congestion intersection near old city. ITMS cameras active. Frequent manual checking by traffic police during peak hours.',
    violations: ['Helmet', 'Triple Riding', 'Wrong Side', 'Overloading'],
    activeHours: '24/7 (cameras), 8AM-10PM (manual)',
    source: 'News Reports / Down To Earth',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-004',
    name: 'Manduadih Crossing',
    lat: 25.3230,
    lng: 83.0180,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'ITMS camera location near Manduadih railway station. Camera connectivity was disrupted in Jan 2025 due to road widening but being restored.',
    violations: ['Helmet', 'Red Light', 'No Parking'],
    activeHours: '24/7 (when operational)',
    source: 'Amar Ujala Jan 2025',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-005',
    name: 'Rathyatra Crossing',
    lat: 25.3053,
    lng: 83.0010,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'ITMS camera intersection. Was temporarily disconnected from command centre in Jan 2025 due to cable damage from road work.',
    violations: ['Red Light', 'Helmet', 'Zebra Line Crossing'],
    activeHours: '24/7 (when operational)',
    source: 'Amar Ujala Jan 2025',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-006',
    name: 'Akashvani Tiraha',
    lat: 25.3188,
    lng: 83.0068,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'T-junction near All India Radio office. ITMS camera location. Cable damage reported Jan 2025.',
    violations: ['Red Light', 'Helmet', 'Wrong Side'],
    activeHours: '24/7 (when operational)',
    source: 'Amar Ujala Jan 2025',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-007',
    name: 'Chowkaghat Crossing',
    lat: 25.3326,
    lng: 82.9963,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Newly equipped with IP cameras (Aug 2026). Cameras monitor up to 70m radius with 15-day recording. Near Sanskrit University.',
    violations: ['Helmet', 'Red Light', 'Speed', 'Triple Riding'],
    activeHours: '24/7',
    source: 'Patrika Aug 2026',
    verified: true,
    lastUpdated: '2026-08'
  },
  {
    id: 'vns-008',
    name: 'Kadam Chauraha',
    lat: 25.3267,
    lng: 82.9880,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Listed in CCTV monitoring expansion. Part of 20-intersection hi-tech camera project funded by Toyota CSR.',
    violations: ['Helmet', 'Red Light', 'Overloading'],
    activeHours: '24/7',
    source: 'Amar Ujala / Prabhat Khabar Apr 2025',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-009',
    name: 'Chittu Pandey Chauraha',
    lat: 25.3150,
    lng: 82.9940,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Named in Smart City CCTV monitoring list. Active surveillance and e-challan generation.',
    violations: ['Helmet', 'Red Light', 'No Parking'],
    activeHours: '24/7',
    source: 'Amar Ujala Apr 2025',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-010',
    name: 'Lanka - BHU Gate',
    lat: 25.2770,
    lng: 83.0057,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Major traffic police checkpoint near BHU main gate. Very frequent helmet and document checks. Heavy enforcement zone especially during university hours.',
    violations: ['Helmet', 'Documents', 'Triple Riding', 'Without License'],
    activeHours: '7AM-11PM',
    source: 'Community / Local Reports',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'vns-011',
    name: 'Varanasi Cantt Area',
    lat: 25.3176,
    lng: 82.9865,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Near Varanasi Junction railway station. Frequent police checking, especially for auto-rickshaws and commercial vehicles. Document checking common.',
    violations: ['Documents', 'Overloading', 'Fitness Certificate', 'Permit'],
    activeHours: '6AM-11PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-012',
    name: 'Nadesar Crossing',
    lat: 25.3330,
    lng: 82.9970,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near Raj Bhavan area. Police checking for VIP route maintenance. Frequent random checks.',
    violations: ['Documents', 'Helmet', 'Tinted Glass'],
    activeHours: '8AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-013',
    name: 'Maldahiya Crossing',
    lat: 25.3083,
    lng: 82.9966,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Busy residential area crossing with camera monitoring. Manual checking during peak hours.',
    violations: ['Helmet', 'Red Light', 'Wrong Side'],
    activeHours: '24/7 (cameras), 9AM-8PM (manual)',
    source: 'Local Reports',
    verified: true,
    lastUpdated: '2025-02'
  },
  {
    id: 'vns-014',
    name: 'Bhelupur Crossing',
    lat: 25.2912,
    lng: 82.9972,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Traffic police regularly stationed here. Helmet and document checks common. Near Bhelupur police station.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '8AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-015',
    name: 'Sarnath - Ashok Pillar Crossing',
    lat: 25.3730,
    lng: 83.0225,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Tourist area with CCTV monitoring. Part of Mahakumbh crowd monitoring points. Camera surveillance active.',
    violations: ['Helmet', 'Speed', 'No Parking'],
    activeHours: '24/7',
    source: 'Amar Ujala - Mahakumbh monitoring',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-016',
    name: 'Dashashwamedh Ghat Road',
    lat: 25.3105,
    lng: 83.0120,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Heavy surveillance near the famous ghat. Part of 16-point Mahakumbh monitoring. E-rickshaw and parking violations common.',
    violations: ['No Entry', 'No Parking', 'Wrong Side'],
    activeHours: '24/7',
    source: 'Smart City Monitoring',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-017',
    name: 'Lohrabir Crossing',
    lat: 25.3252,
    lng: 83.0003,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Known congestion point with camera monitoring. Identified in Down To Earth report as major trouble spot.',
    violations: ['Helmet', 'Red Light', 'Overloading'],
    activeHours: '24/7',
    source: 'Down To Earth / News',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-018',
    name: 'Beniyabagh',
    lat: 25.3200,
    lng: 83.0070,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Known congestion and enforcement area. Camera monitoring active. Near busy commercial zone.',
    violations: ['Helmet', 'No Parking', 'Wrong Side'],
    activeHours: '24/7',
    source: 'Down To Earth',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-019',
    name: 'Kabir Chaura',
    lat: 25.3180,
    lng: 83.0105,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near Kabir Chaura hospital area. Police frequently check for helmets and documents in the narrow lanes.',
    violations: ['Helmet', 'Documents', 'Wrong Side'],
    activeHours: '9AM-8PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-02'
  },
  {
    id: 'vns-020',
    name: 'Kachhari (Court) Area',
    lat: 25.3233,
    lng: 83.0100,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Near district court complex. Identified as congestion and enforcement hotspot. Heavy police presence.',
    violations: ['No Parking', 'Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-6PM',
    source: 'Down To Earth / Local',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-021',
    name: 'Mahmoorganj Crossing',
    lat: 25.3390,
    lng: 82.9830,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Busy commercial crossing. Frequent traffic police checks during peak market hours.',
    violations: ['Helmet', 'Triple Riding', 'No Parking'],
    activeHours: '9AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-022',
    name: 'Pandeypur - Traffic Police Lines',
    lat: 25.3480,
    lng: 82.9780,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'District Traffic Police HQ area on Kachehari Rd, DIG Colony. Very heavy enforcement zone.',
    violations: ['All Violations'],
    activeHours: '24/7',
    source: 'Official - Police Lines',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'vns-023',
    name: 'DLW Crossing',
    lat: 25.3545,
    lng: 82.9650,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near Diesel Locomotive Works colony. Police checking common at the main gate crossing.',
    violations: ['Helmet', 'Speed', 'Documents'],
    activeHours: '7AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-024',
    name: 'Shivpur - Panchkoshi Road',
    lat: 25.2770,
    lng: 82.9980,
    category: 'mobile_patrol',
    district: 'varanasi',
    severity: 'medium',
    description: 'Mobile patrol zone on Panchkoshi Marg. Random checks for two-wheelers especially.',
    violations: ['Helmet', 'Documents', 'Without License'],
    activeHours: '9AM-7PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-025',
    name: 'Namo Ghat',
    lat: 25.2900,
    lng: 83.0100,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Part of 16-point Mahakumbh monitoring system. Surveillance cameras and e-challan active.',
    violations: ['No Parking', 'Helmet', 'Speed'],
    activeHours: '24/7',
    source: 'Amar Ujala - Mahakumbh monitoring',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-026',
    name: 'Assi Ghat Area',
    lat: 25.2850,
    lng: 83.0070,
    category: 'itms_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Tourist area with Mahakumbh monitoring cameras. No parking enforcement heavy near ghat.',
    violations: ['No Parking', 'No Entry', 'Speed'],
    activeHours: '24/7',
    source: 'Smart City Monitoring',
    verified: true,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-027',
    name: 'Luxa Road',
    lat: 25.3140,
    lng: 83.0060,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near police station. Frequent document and helmet checks on this busy commercial road.',
    violations: ['Helmet', 'Documents', 'No Parking'],
    activeHours: '8AM-10PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },

  // ============================================================
  // VARANASI - ANPR CAMERA LOCATIONS
  // ============================================================
  {
    id: 'vns-028',
    name: 'ANPR - Sigra Main Road',
    lat: 25.3195,
    lng: 82.9900,
    category: 'anpr_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'ANPR camera connected to ICCC. Automatic number plate scanning for stolen vehicles, blacklisted plates, and violation tracking.',
    violations: ['All Violations - Automatic'],
    activeHours: '24/7',
    source: 'ICCC - 108 ANPR Network',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-029',
    name: 'ANPR - Cantt Station Road',
    lat: 25.3170,
    lng: 82.9880,
    category: 'anpr_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'ANPR camera on main approach road to Varanasi Junction. Number plate scanning active 24/7.',
    violations: ['All Violations - Automatic'],
    activeHours: '24/7',
    source: 'ICCC - 108 ANPR Network',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-030',
    name: 'ANPR - Lanka Flyover',
    lat: 25.2790,
    lng: 83.0040,
    category: 'anpr_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'ANPR camera on the Lanka flyover approach. Monitors traffic on major BHU corridor.',
    violations: ['Speed', 'Stolen Vehicle Detection'],
    activeHours: '24/7',
    source: 'ICCC - 108 ANPR Network',
    verified: true,
    lastUpdated: '2025-04'
  },

  // ============================================================
  // VARANASI - RING ROAD & HIGHWAY SPOTS
  // ============================================================
  {
    id: 'vns-031',
    name: 'Ring Road - Ramnagar Side',
    lat: 25.2863,
    lng: 82.9500,
    category: 'speed_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Speed camera zone on Ring Road near Ramnagar. Speed limit 60 km/h strictly enforced.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7',
    source: 'Community / Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-032',
    name: 'Ring Road - Harhua Junction',
    lat: 25.3700,
    lng: 82.9400,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Major highway junction. Heavy vehicle checking and diversion point. Police checkpoint for NH traffic entering city.',
    violations: ['Overloading', 'Permit', 'Fitness', 'Speed'],
    activeHours: '24/7',
    source: 'Traffic Diversion Reports',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'vns-033',
    name: 'Ring Road - Lohta Industrial Area',
    lat: 25.3800,
    lng: 82.9800,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near industrial zone. Commercial vehicle checking common. Overloading enforcement.',
    violations: ['Overloading', 'Documents', 'Permit'],
    activeHours: '8AM-10PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-034',
    name: 'Ring Road - Rohania',
    lat: 25.3600,
    lng: 82.9300,
    category: 'speed_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Speed monitoring zone on Ring Road. Radar-based speed detection reported.',
    violations: ['Speed', 'Helmet'],
    activeHours: '24/7',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-035',
    name: 'NH-19 - Chaubeypur',
    lat: 25.3900,
    lng: 83.0500,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Highway checkpoint on NH-19 (Varanasi-Chandauli direction). Heavy vehicle permit checking.',
    violations: ['Overloading', 'Permit', 'Speed', 'Fitness Certificate'],
    activeHours: '24/7',
    source: 'Highway Police Reports',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'vns-036',
    name: 'NH-19 - Mohansarai',
    lat: 25.3400,
    lng: 83.0800,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'high',
    description: 'Major checkpoint near Mughalsarai/Mohansarai on NH-19. Document and vehicle checking for interstate traffic.',
    violations: ['Documents', 'Permit', 'Overloading', 'Speed'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-037',
    name: 'Babatpur Airport Road',
    lat: 25.4524,
    lng: 82.8591,
    category: 'speed_camera',
    district: 'varanasi',
    severity: 'medium',
    description: 'Speed enforcement on the airport approach road. Speed limit strictly enforced due to VIP movement.',
    violations: ['Speed', 'No Parking'],
    activeHours: '24/7',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-038',
    name: 'Akhri Bypass',
    lat: 25.3100,
    lng: 82.9500,
    category: 'mobile_patrol',
    district: 'varanasi',
    severity: 'high',
    description: 'Known for mobile patrol enforcement. Recent viral video led to Rs 9,000 challan. Speed and stunt checking zone.',
    violations: ['Speed', 'Stunts', 'Racing', 'Helmet'],
    activeHours: '24/7',
    source: 'Newstrack - Viral Video Report',
    verified: true,
    lastUpdated: '2025-12'
  },
  {
    id: 'vns-039',
    name: 'Varanasi-Gorakhpur Highway (DIG Colony)',
    lat: 25.3480,
    lng: 82.9700,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Traffic police checkpoint listed on Mappls. Regular checking on the Gorakhpur highway approach.',
    violations: ['Documents', 'Helmet', 'Permit'],
    activeHours: '8AM-10PM',
    source: 'Mappls Map Listing',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-040',
    name: 'Sanskrit University Road Checkpoint',
    lat: 25.3326,
    lng: 82.9960,
    category: 'police_checkpoint',
    district: 'varanasi',
    severity: 'medium',
    description: 'Traffic Police Checking Post listed on Mappls. Near Sampurnanand Sanskrit University.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '9AM-8PM',
    source: 'Mappls Map Listing',
    verified: true,
    lastUpdated: '2025-04'
  },

  // ============================================================
  // VARANASI - RED LIGHT CAMERA LOCATIONS
  // ============================================================
  {
    id: 'vns-041',
    name: 'Red Light Cam - Godowlia Signal',
    lat: 25.3112,
    lng: 83.0100,
    category: 'red_light_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'NPR camera-based automatic e-challan for red light and zebra line crossing violations. Fully automated.',
    violations: ['Red Light', 'Zebra Line Crossing'],
    activeHours: '24/7',
    source: 'Amar Ujala - NPR Camera Report',
    verified: true,
    lastUpdated: '2024-11'
  },
  {
    id: 'vns-042',
    name: 'Red Light Cam - Sigra Signal',
    lat: 25.3192,
    lng: 82.9920,
    category: 'red_light_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Automatic red light violation detection with NPR. E-challan issued directly to registered mobile.',
    violations: ['Red Light', 'Zebra Line Crossing'],
    activeHours: '24/7',
    source: 'Smart City ITMS',
    verified: true,
    lastUpdated: '2024-11'
  },
  {
    id: 'vns-043',
    name: 'Red Light Cam - Lanka Signal',
    lat: 25.2775,
    lng: 83.0055,
    category: 'red_light_camera',
    district: 'varanasi',
    severity: 'high',
    description: 'Red light violation detection at Lanka crossing near BHU. High student traffic area.',
    violations: ['Red Light', 'Zebra Line Crossing'],
    activeHours: '24/7',
    source: 'Smart City ITMS',
    verified: true,
    lastUpdated: '2024-11'
  },

  // ============================================================
  // VARANASI - COMMUNITY REPORTED HIDDEN SPOTS
  // ============================================================
  {
    id: 'vns-044',
    name: 'Sunderpur - Hidden Checking',
    lat: 25.2800,
    lng: 82.9880,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Traffic police often set up temporary checking near Sunderpur flyover. Helmet and document checking for two-wheelers.',
    violations: ['Helmet', 'Documents'],
    activeHours: '10AM-6PM (random)',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-045',
    name: 'Paharia - Speed Trap',
    lat: 25.3350,
    lng: 83.0200,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Locals report mobile speed radar deployment on the straight road near Paharia area.',
    violations: ['Speed'],
    activeHours: 'Random',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-03'
  },
  {
    id: 'vns-046',
    name: 'Durgakund Road',
    lat: 25.2920,
    lng: 83.0010,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Narrow road near Durga temple. Police checking for wrong-side driving and triple riding common.',
    violations: ['Wrong Side', 'Triple Riding', 'Helmet'],
    activeHours: '9AM-7PM',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-047',
    name: 'Chowka Ghat Road',
    lat: 25.3100,
    lng: 83.0150,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Known congestion point in old city. Manual challan by on-foot traffic police. Identified in Down To Earth report.',
    violations: ['Wrong Side', 'No Entry', 'Helmet'],
    activeHours: '8AM-9PM',
    source: 'Down To Earth / Community',
    verified: false,
    lastUpdated: '2025-01'
  },
  {
    id: 'vns-048',
    name: 'Orderly Bazaar',
    lat: 25.3160,
    lng: 82.9850,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'low',
    description: 'Commercial area near Cantt. Occasional traffic police checking during festivals and peak hours.',
    violations: ['No Parking', 'Helmet'],
    activeHours: 'Occasional',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-02'
  },
  {
    id: 'vns-049',
    name: 'IP Mall - Sigra Flyover',
    lat: 25.3200,
    lng: 82.9870,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Near IP Mall and Sigra flyover. Speed checking and helmet enforcement reported by locals.',
    violations: ['Speed', 'Helmet', 'No Parking'],
    activeHours: '10AM-8PM',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-04'
  },
  {
    id: 'vns-050',
    name: 'Bhojubeer Crossing',
    lat: 25.3050,
    lng: 82.9890,
    category: 'community_reported',
    district: 'varanasi',
    severity: 'medium',
    description: 'Traffic police frequently station here during evening hours. Two-wheeler checking is common.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '4PM-9PM',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-03'
  },

  // ============================================================
  // CHANDAULI DISTRICT
  // ============================================================
  {
    id: 'chn-001',
    name: 'Chandauli City Center',
    lat: 25.2583,
    lng: 83.2683,
    category: 'police_checkpoint',
    district: 'chandauli',
    severity: 'high',
    description: 'Main city checkpoint. Part of zero-fatality campaign. 4,464 challans and Rs 43.24 lakh in fines collected.',
    violations: ['Helmet', 'Documents', 'Overloading', 'Speed'],
    activeHours: '8AM-10PM',
    source: 'Patrika - Zero Fatality Drive',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'chn-002',
    name: 'Mughalsarai Junction Area',
    lat: 25.2816,
    lng: 83.1194,
    category: 'police_checkpoint',
    district: 'chandauli',
    severity: 'high',
    description: 'Major railway junction area. Heavy traffic police presence. Document and helmet checking.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '7AM-11PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'chn-003',
    name: 'NH-19 Chandauli Bypass',
    lat: 25.2650,
    lng: 83.2500,
    category: 'speed_camera',
    district: 'chandauli',
    severity: 'high',
    description: 'Speed monitoring on the Chandauli bypass section of NH-19. Highway patrol active.',
    violations: ['Speed', 'Overloading', 'Lane Violation'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'chn-004',
    name: 'Chandauli-Varanasi Road Toll',
    lat: 25.2700,
    lng: 83.2000,
    category: 'police_checkpoint',
    district: 'chandauli',
    severity: 'medium',
    description: 'Near toll plaza area. Police checking for commercial vehicles. Documents and fitness checks.',
    violations: ['Permit', 'Fitness', 'Overloading'],
    activeHours: '24/7',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },

  // ============================================================
  // JAUNPUR DISTRICT
  // ============================================================
  {
    id: 'jnp-001',
    name: 'Jaunpur City - Olandganj Crossing',
    lat: 25.7464,
    lng: 82.6836,
    category: 'police_checkpoint',
    district: 'jaunpur',
    severity: 'high',
    description: 'Main city crossing. Part of zero-fatality campaign. 6,528 challans and Rs 61.43 lakh in fines collected.',
    violations: ['Helmet', 'Documents', 'Red Light', 'Overloading'],
    activeHours: '7AM-11PM',
    source: 'Patrika - Zero Fatality Drive',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'jnp-002',
    name: 'Jaunpur - Gomti Bridge',
    lat: 25.7470,
    lng: 82.6850,
    category: 'police_checkpoint',
    district: 'jaunpur',
    severity: 'high',
    description: 'Major crossing point over Gomti river. Heavy traffic enforcement. Overloading checks for trucks.',
    violations: ['Overloading', 'Speed', 'Documents'],
    activeHours: '24/7',
    source: 'Local Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'jnp-003',
    name: 'NH-56 Jaunpur Bypass',
    lat: 25.7500,
    lng: 82.6800,
    category: 'speed_camera',
    district: 'jaunpur',
    severity: 'medium',
    description: 'Speed enforcement on the Jaunpur bypass section. Highway patrol zone.',
    violations: ['Speed', 'Lane Violation'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'jnp-004',
    name: 'Jaunpur-Varanasi Road (Badlapur)',
    lat: 25.5500,
    lng: 82.8200,
    category: 'mobile_patrol',
    district: 'jaunpur',
    severity: 'medium',
    description: 'Mobile patrol zone on Jaunpur-Varanasi state highway. Random speed and document checks.',
    violations: ['Speed', 'Documents', 'Helmet'],
    activeHours: 'Random daytime',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-04'
  },

  // ============================================================
  // MIRZAPUR DISTRICT
  // ============================================================
  {
    id: 'mzp-001',
    name: 'Mirzapur City - Dandepur Crossing',
    lat: 25.1500,
    lng: 82.5800,
    category: 'police_checkpoint',
    district: 'mirzapur',
    severity: 'high',
    description: 'Main city checkpoint. Regular traffic enforcement drives.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-10PM',
    source: 'Local Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'mzp-002',
    name: 'Vindhyachal - Temple Road',
    lat: 25.1500,
    lng: 82.5600,
    category: 'police_checkpoint',
    district: 'mirzapur',
    severity: 'medium',
    description: 'Near Vindhyachal temple. Heavy pilgrimage traffic. Police checking and no-parking enforcement.',
    violations: ['No Parking', 'Helmet', 'Overloading'],
    activeHours: '6AM-10PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'mzp-003',
    name: 'NH-19 Mirzapur - Chunar Road',
    lat: 25.1400,
    lng: 82.8700,
    category: 'speed_camera',
    district: 'mirzapur',
    severity: 'high',
    description: 'Speed enforcement zone on NH-19 near Chunar fort area. Speed limit strictly monitored.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'mzp-004',
    name: 'Chunar Bridge Checkpoint',
    lat: 25.1300,
    lng: 82.8800,
    category: 'police_checkpoint',
    district: 'mirzapur',
    severity: 'medium',
    description: 'Near Chunar fort and bridge. Vehicle checking for interstate traffic.',
    violations: ['Documents', 'Permit', 'Overloading'],
    activeHours: '24/7',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-03'
  },
  {
    id: 'mzp-005',
    name: 'Mirzapur-Varanasi Road (Lalganj)',
    lat: 25.2000,
    lng: 82.7500,
    category: 'mobile_patrol',
    district: 'mirzapur',
    severity: 'medium',
    description: 'Highway mobile patrol zone. Random checks on Mirzapur-Varanasi corridor.',
    violations: ['Speed', 'Helmet', 'Documents'],
    activeHours: 'Random',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-04'
  },

  // ============================================================
  // SONBHADRA DISTRICT
  // ============================================================
  {
    id: 'snb-001',
    name: 'Robertsganj City Center',
    lat: 24.6950,
    lng: 83.0650,
    category: 'police_checkpoint',
    district: 'sonbhadra',
    severity: 'high',
    description: 'District HQ. Over 34,000 challans issued. Major enforcement zone with Rs 4.65 crore in fines.',
    violations: ['Helmet', 'Documents', 'Overloading', 'Speed'],
    activeHours: '8AM-10PM',
    source: 'ITDC India Report',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'snb-002',
    name: 'Renukoot - Hindalco Area',
    lat: 24.2117,
    lng: 83.0333,
    category: 'police_checkpoint',
    district: 'sonbhadra',
    severity: 'medium',
    description: 'Near industrial area. Heavy vehicle checking common. Documents and overloading checks.',
    violations: ['Overloading', 'Documents', 'Helmet'],
    activeHours: '7AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'snb-003',
    name: 'NH-39 Sonbhadra',
    lat: 24.5000,
    lng: 83.0500,
    category: 'speed_camera',
    district: 'sonbhadra',
    severity: 'medium',
    description: 'Highway speed monitoring on NH-39. Long straight stretches make speed enforcement common.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'snb-004',
    name: 'Obra Dam Road',
    lat: 24.4200,
    lng: 82.9900,
    category: 'mobile_patrol',
    district: 'sonbhadra',
    severity: 'low',
    description: 'Near Obra dam. Occasional police checks on the approach road.',
    violations: ['Documents', 'Helmet'],
    activeHours: 'Random daytime',
    source: 'Community Reports',
    verified: false,
    lastUpdated: '2025-03'
  },

  // ============================================================
  // BHADOHI (SANT RAVIDAS NAGAR)
  // ============================================================
  {
    id: 'bhd-001',
    name: 'Bhadohi City - Main Chauraha',
    lat: 25.3950,
    lng: 82.5700,
    category: 'police_checkpoint',
    district: 'bhadohi',
    severity: 'high',
    description: 'District main crossing. Carpet industry area with heavy commercial traffic. Enforcement drive active.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-10PM',
    source: 'Local Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'bhd-002',
    name: 'NH-2 (old) Bhadohi Stretch',
    lat: 25.4000,
    lng: 82.5750,
    category: 'speed_camera',
    district: 'bhadohi',
    severity: 'medium',
    description: 'Speed monitoring on the old NH-2 stretch through Bhadohi. Highway patrol zone.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'bhd-003',
    name: 'Gyanpur - NH-135A',
    lat: 25.3300,
    lng: 82.4900,
    category: 'police_checkpoint',
    district: 'bhadohi',
    severity: 'medium',
    description: 'Checkpoint on NH-135A near Gyanpur. Interstate commercial vehicle checking.',
    violations: ['Permit', 'Documents', 'Overloading'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-03'
  },

  // ============================================================
  // GHAZIPUR DISTRICT
  // ============================================================
  {
    id: 'gzp-001',
    name: 'Ghazipur City Center',
    lat: 25.5878,
    lng: 83.5747,
    category: 'police_checkpoint',
    district: 'ghazipur',
    severity: 'high',
    description: 'District main crossing. Part of zero-fatality road safety campaign in Varanasi range.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-10PM',
    source: 'Patrika - Zero Fatality Drive',
    verified: true,
    lastUpdated: '2025-05'
  },
  {
    id: 'gzp-002',
    name: 'Ghazipur - Ganga Ghat Road',
    lat: 25.5900,
    lng: 83.5750,
    category: 'police_checkpoint',
    district: 'ghazipur',
    severity: 'medium',
    description: 'Near the Ganga ghat area. No-parking and helmet enforcement.',
    violations: ['No Parking', 'Helmet'],
    activeHours: '7AM-9PM',
    source: 'Community Reports',
    verified: true,
    lastUpdated: '2025-04'
  },
  {
    id: 'gzp-003',
    name: 'NH-19 Ghazipur Bypass',
    lat: 25.5800,
    lng: 83.5600,
    category: 'speed_camera',
    district: 'ghazipur',
    severity: 'medium',
    description: 'Highway speed enforcement on NH-19 bypass around Ghazipur.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7',
    source: 'Highway Reports',
    verified: true,
    lastUpdated: '2025-04'
  },

  // ============================================================
  // VARANASI - 15-INTERSECTION MONITORING LIST (Feb 2025)
  // ============================================================
  {
    id: 'vns-051', name: 'Dafi Crossing', lat: 25.2850, lng: 83.0400,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Part of 15-intersection active monitoring. Station heads send video every 2 hours to Police Commissioner.',
    violations: ['Helmet', 'Red Light', 'Documents', 'Overloading'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-052', name: 'Tengra Mod', lat: 25.3400, lng: 83.0100,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under 2-hourly video monitoring by Police Commissioner. Regular enforcement.',
    violations: ['Helmet', 'Red Light', 'Wrong Side'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-053', name: 'Khajuri Ring Road', lat: 25.3550, lng: 82.9450,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Ring Road junction under active 2-hourly video monitoring. Speed and overloading checks.',
    violations: ['Speed', 'Overloading', 'Helmet', 'Documents'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-054', name: 'Gilat Bazar', lat: 25.2750, lng: 82.9700,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under active 2-hourly video monitoring. Enforcement zone near southern Varanasi.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-055', name: 'Rajghat Bridge', lat: 25.3260, lng: 83.0355,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Near Malviya Bridge. Under 2-hourly monitoring. Major city entry point. Traffic often diverted.',
    violations: ['Overloading', 'Speed', 'Documents', 'No Entry'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025 / Jan 2026', verified: true, lastUpdated: '2026-01'
  },
  {
    id: 'vns-056', name: 'Padav Crossing', lat: 25.3300, lng: 83.0300,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under active monitoring. Bhadaon Chungi to Padav corridor heavily watched.',
    violations: ['Helmet', 'Red Light', 'Wrong Side'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-057', name: 'Bhadaon Chungi', lat: 25.3200, lng: 83.0300,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Entry/exit checkpoint under 2-hourly monitoring. Heavy document and permit checking.',
    violations: ['Documents', 'Overloading', 'Helmet', 'Permit'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-058', name: 'Chandpur', lat: 25.3500, lng: 83.0400,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Part of 15-intersection monitoring list. Active enforcement.',
    violations: ['Helmet', 'Documents', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-059', name: 'Samne Ghat', lat: 25.3050, lng: 83.0180,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Ghat area under 2-hourly video monitoring. No parking and wrong-side enforcement.',
    violations: ['No Parking', 'Wrong Side', 'Helmet'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-060', name: 'Golgadda Crossing', lat: 25.3160, lng: 83.0030,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Major crossing under active 2-hourly monitoring. Central location with high traffic.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'Triple Riding'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },

  // ============================================================
  // VARANASI - 20-INTERSECTION CAMERA PROJECT (Toyota CSR)
  // ============================================================
  {
    id: 'vns-061', name: 'TD College Crossing', lat: 25.3200, lng: 82.9950,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Part of 20-intersection hi-tech camera project. Rs 3.07 crore Toyota Kirloskar CSR funded.',
    violations: ['Red Light', 'Helmet', 'Speed', 'Zebra Line'],
    activeHours: '24/7', source: 'Amar Ujala / Prabhat Khabar Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-062', name: 'Midhi Crossing', lat: 25.3250, lng: 82.9850,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Selected for hi-tech camera installation in 20-intersection project.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-063', name: 'NCC Crossing', lat: 25.3280, lng: 82.9900,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Named in 20-intersection camera project. Hi-tech surveillance cameras planned.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-064', name: 'Kunwar Singh Crossing', lat: 25.3100, lng: 82.9900,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Part of 20-intersection hi-tech camera project by Toyota CSR and Smart City.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-065', name: 'Gadwar Road Crossing', lat: 25.3350, lng: 83.0050,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Selected based on Smart City and traffic police survey for camera installation.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-066', name: 'Hanumanghari Temple Crossing', lat: 25.3100, lng: 83.0080,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Near Hanumanghari temple. Part of 20-intersection camera installation.',
    violations: ['Red Light', 'Helmet', 'No Parking'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-067', name: 'Shaheed Park Area', lat: 25.3200, lng: 82.9800,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Near Shaheed Park. Part of 20-intersection camera project.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-068', name: 'Bishunpur Crossing', lat: 25.3400, lng: 82.9600,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Named in expanded camera installation project. Survey-selected intersection.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-069', name: 'Kakarmatta Bridge', lat: 25.3240, lng: 83.0200,
    category: 'community_reported', district: 'varanasi', severity: 'high',
    description: 'Near Manduadih station. Severe jams. Manual challan during peak hours.',
    violations: ['Helmet', 'Wrong Side', 'No Parking'],
    activeHours: '8AM-9PM', source: 'Amar Ujala Video Jan 2026', verified: true, lastUpdated: '2026-01'
  },
  {
    id: 'vns-070', name: 'Phulwaria Crossing', lat: 25.3400, lng: 82.9850,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Congestion point from PIB road corridor report. Traffic police checking common.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-10PM', source: 'PIB / JICA Road Corridor Report', verified: true, lastUpdated: '2025-05'
  },

  // ============================================================
  // VARANASI - ADDITIONAL MONITORED & HIDDEN SPOTS
  // ============================================================
  {
    id: 'vns-071', name: 'Sankat Mochan Temple Area', lat: 25.2890, lng: 83.0040,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Part of 16-point command center monitoring. CCTV near Sankat Mochan temple for crowd and traffic surveillance.',
    violations: ['No Parking', 'No Entry', 'Helmet'],
    activeHours: '24/7', source: 'Amar Ujala - 16 Point Monitoring', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-072', name: 'Kal Bhairav Temple Area', lat: 25.3155, lng: 83.0135,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Command center monitored point near Kal Bhairav temple. Part of 16-point Mahakumbh monitoring.',
    violations: ['No Parking', 'Wrong Side', 'No Entry'],
    activeHours: '24/7', source: 'Amar Ujala - 16 Point Monitoring', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-073', name: 'Sonarpura', lat: 25.3130, lng: 83.0110,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Monitored from ICCC command center. Part of 16-point camera monitoring system.',
    violations: ['Wrong Side', 'No Parking', 'Helmet'],
    activeHours: '24/7', source: 'Amar Ujala - Command Center', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-074', name: 'Varanasi City Railway Station', lat: 25.3340, lng: 83.0190,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Major railway station monitored from ICCC. Part of 16-point surveillance. Heavy e-rickshaw and auto checking.',
    violations: ['No Parking', 'Overloading', 'Documents', 'Helmet'],
    activeHours: '24/7', source: 'Amar Ujala - 16 Point Monitoring', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-075', name: 'Lahartara Chauraha', lat: 25.3570, lng: 82.9780,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Traffic Police Checking Post on DLW Road. Regular checking for helmets, documents, and commercial vehicles.',
    violations: ['Helmet', 'Documents', 'Overloading', 'Permit'],
    activeHours: '7AM-10PM', source: 'Mappls / Directory Listings', verified: true, lastUpdated: '2025-05'
  },
  {
    id: 'vns-076', name: 'Parao - Mint House', lat: 25.3300, lng: 82.9950,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Near old Mint area. Frequent police checking for two-wheelers. Hidden checking during evening hours.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '9AM-9PM', source: 'Community Reports', verified: false, lastUpdated: '2025-05'
  },
  {
    id: 'vns-077', name: 'Malviya Chowk - Lanka', lat: 25.2800, lng: 83.0045,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Major intersection near Lanka. ICCC command center monitored. Heavy student and commuter traffic zone.',
    violations: ['Helmet', 'Red Light', 'Triple Riding', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala - 16 Point Monitoring', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-078', name: 'Cantt Railway Station Entrance', lat: 25.3178, lng: 82.9845,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Varanasi Junction main entrance under ICCC surveillance. E-challan for no parking and wrong side. 16-point monitored location.',
    violations: ['No Parking', 'Wrong Side', 'Overloading', 'Documents'],
    activeHours: '24/7', source: 'Amar Ujala - 16 Point Monitoring', verified: true, lastUpdated: '2025-01'
  },
  {
    id: 'vns-079', name: 'Teliabagh', lat: 25.2730, lng: 82.9950,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Near BHU south campus area. Locals report hidden police checking behind trees and parked vehicles.',
    violations: ['Helmet', 'Documents', 'Without License'],
    activeHours: '10AM-6PM (random)', source: 'Community Reports', verified: false, lastUpdated: '2025-05'
  },
  {
    id: 'vns-080', name: 'Sigra Stadium Road', lat: 25.3210, lng: 82.9935,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Near Sigra Stadium. Mobile checking unit frequently parked here. Helmet and document checks.',
    violations: ['Helmet', 'Speed', 'Documents'],
    activeHours: '9AM-7PM', source: 'Community Reports', verified: false, lastUpdated: '2025-04'
  },
  {
    id: 'vns-081', name: 'Nagwa - Lanka Road', lat: 25.2730, lng: 83.0010,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Hidden checking near Nagwa between Lanka and Assi. Plain-clothes traffic police reported by students.',
    violations: ['Helmet', 'Triple Riding', 'Without License'],
    activeHours: '8AM-8PM', source: 'Community / Student Reports', verified: false, lastUpdated: '2025-05'
  },
  {
    id: 'vns-082', name: 'Kamachha Crossing', lat: 25.3050, lng: 82.9950,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Near Kamachha area. Traffic police stationed at junction during peak hours.',
    violations: ['Helmet', 'Wrong Side', 'Red Light'],
    activeHours: '8AM-9PM', source: 'Community Reports', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-083', name: 'Girja Ghar - Church Crossing', lat: 25.3140, lng: 82.9870,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Near prominent church landmark. Regular checking post during morning and evening hours.',
    violations: ['Helmet', 'Documents', 'No Parking'],
    activeHours: '8AM-8PM', source: 'Community Reports', verified: true, lastUpdated: '2025-03'
  },
  {
    id: 'vns-084', name: 'Jagatganj - Mint House Road', lat: 25.3270, lng: 82.9990,
    category: 'community_reported', district: 'varanasi', severity: 'low',
    description: 'Narrow road with occasional mobile checking. Speed trap reported on straight stretch.',
    violations: ['Speed', 'Helmet', 'Wrong Side'],
    activeHours: 'Random', source: 'Community Reports', verified: false, lastUpdated: '2025-04'
  },
  {
    id: 'vns-085', name: 'Ravindrapuri Crossing', lat: 25.2960, lng: 82.9970,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Near Ravindrapuri colony. Traffic police checking common on this busy residential road.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '9AM-7PM', source: 'Community Reports', verified: true, lastUpdated: '2025-04'
  },

  // ============================================================
  // SONBHADRA - ADDITIONAL SPOTS
  // ============================================================
  {
    id: 'snb-005', name: 'Badhouli Chowk - Robertsganj', lat: 24.6900, lng: 83.0600,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'Police assistance center with 24-hour CCTV surveillance. Watching for suspicious vehicles and traffic violations.',
    violations: ['Helmet', 'Documents', 'Suspicious Vehicle'],
    activeHours: '24/7', source: 'Newstrack - Police Assistance Center', verified: true, lastUpdated: '2025-11'
  },
  {
    id: 'snb-006', name: 'Churk Mod - SP Crossing', lat: 24.7850, lng: 82.9800,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Near SP office crossing at Churk turn. Road safety checkpoints and awareness drives held here.',
    violations: ['Helmet', 'Documents', 'Wrong Side'],
    activeHours: '8AM-8PM', source: 'Newstrack - Road Safety Drive', verified: true, lastUpdated: '2025-10'
  },
  {
    id: 'snb-007', name: 'Medical College Road - Robertsganj', lat: 24.6980, lng: 83.0700,
    category: 'mobile_patrol', district: 'sonbhadra', severity: 'medium',
    description: 'Mobile checking zone. Black film and modification checks. Scorpio challaned here for black film.',
    violations: ['Tinted Glass', 'Modified Vehicle', 'Documents'],
    activeHours: 'Random', source: 'Newstrack Nov 2026', verified: true, lastUpdated: '2026-11'
  },
  {
    id: 'snb-008', name: 'Myorpur Crossing', lat: 24.5700, lng: 82.7600,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Town crossing with periodic traffic enforcement. Document checking for heavy vehicles.',
    violations: ['Documents', 'Overloading', 'Helmet'],
    activeHours: '8AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2025-04'
  },
  {
    id: 'snb-009', name: 'Dudhi Town', lat: 24.3500, lng: 83.2600,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'low',
    description: 'Small town crossing. Occasional police checking during festivals and elections.',
    violations: ['Helmet', 'Documents'],
    activeHours: 'Occasional', source: 'Community Reports', verified: false, lastUpdated: '2025-03'
  },

  // ============================================================
  // CHANDAULI - ADDITIONAL SPOTS
  // ============================================================
  {
    id: 'chn-005', name: 'Sakaldiha Town', lat: 25.3300, lng: 83.3200,
    category: 'police_checkpoint', district: 'chandauli', severity: 'medium',
    description: 'Town center checkpoint. Part of district-wide zero fatality campaign.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-8PM', source: 'Patrika - Zero Fatality Drive', verified: true, lastUpdated: '2025-05'
  },
  {
    id: 'chn-006', name: 'NH-19 Mughalsarai Flyover', lat: 25.2800, lng: 83.1200,
    category: 'speed_camera', district: 'chandauli', severity: 'high',
    description: 'Speed monitoring on the flyover. Highway patrol and speed radar reported.',
    violations: ['Speed', 'Lane Violation'],
    activeHours: '24/7', source: 'Highway Reports', verified: true, lastUpdated: '2025-04'
  },

  // ============================================================
  // JAUNPUR - ADDITIONAL SPOTS
  // ============================================================
  {
    id: 'jnp-005', name: 'Mariahu Town', lat: 25.6200, lng: 82.5900,
    category: 'police_checkpoint', district: 'jaunpur', severity: 'medium',
    description: 'Town crossing on Jaunpur-Varanasi road. Regular checking post.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-8PM', source: 'Community Reports', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'jnp-006', name: 'Shahganj Crossing', lat: 25.8300, lng: 82.5700,
    category: 'police_checkpoint', district: 'jaunpur', severity: 'medium',
    description: 'Major crossing in Shahganj town. Regular traffic enforcement.',
    violations: ['Helmet', 'Documents', 'Speed'],
    activeHours: '8AM-9PM', source: 'Community Reports', verified: true, lastUpdated: '2025-04'
  },

  // ============================================================
  // MIRZAPUR - ADDITIONAL SPOTS
  // ============================================================
  {
    id: 'mzp-006', name: 'Ahraura Town', lat: 25.0200, lng: 83.0300,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Town center checkpoint on Mirzapur-Robertsganj road. Vehicle document checking.',
    violations: ['Helmet', 'Documents', 'Overloading'],
    activeHours: '8AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2025-04'
  },

  // ============================================================
  // GHAZIPUR - ADDITIONAL SPOTS
  // ============================================================
  {
    id: 'gzp-004', name: 'Mohammadabad Town', lat: 25.6100, lng: 83.6800,
    category: 'police_checkpoint', district: 'ghazipur', severity: 'medium',
    description: 'Town crossing. Part of Varanasi range road safety campaign. Regular checking.',
    violations: ['Helmet', 'Documents', 'Speed'],
    activeHours: '8AM-8PM', source: 'District Police Reports', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'gzp-005', name: 'Saidpur Town', lat: 25.5600, lng: 83.5200,
    category: 'police_checkpoint', district: 'ghazipur', severity: 'low',
    description: 'Small town checking post on Ghazipur-Varanasi road.',
    violations: ['Helmet', 'Documents'],
    activeHours: '9AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2025-03'
  },

  // ============================================================
  // VARANASI - NEW TIMER/CAMERA INTERSECTIONS (Dalimss News 2026)
  // ============================================================
  {
    id: 'vns-086', name: 'Andharapul Crossing', lat: 25.3220, lng: 82.9870,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Major intersection with countdown timer and ITMS cameras. Part of 21-intersection Municipal Corporation project (Rs 1.44 crore).',
    violations: ['Red Light', 'Helmet', 'Speed', 'Zebra Line'],
    activeHours: '24/7', source: 'Dalimss News / Municipal Corp', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-087', name: 'Bhikharipur Crossing', lat: 25.3350, lng: 82.9750,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Countdown timer and camera-equipped intersection. Part of 21-intersection project.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Dalimss News / Municipal Corp', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-088', name: 'Murdaila Tiraha', lat: 25.3450, lng: 82.9700,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'T-junction with new countdown timer and traffic cameras. Part of 21-intersection Municipal project.',
    violations: ['Red Light', 'Helmet', 'Speed', 'Wrong Side'],
    activeHours: '24/7', source: 'Dalimss News / Municipal Corp', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-089', name: 'Kachahari Crossing', lat: 25.3240, lng: 83.0110,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Near district court. Timer-equipped intersection with ITMS cameras. Part of 21-intersection project.',
    violations: ['Red Light', 'Helmet', 'No Parking', 'Speed'],
    activeHours: '24/7', source: 'Dalimss News / Municipal Corp', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-090', name: 'Pandeypur Crossing', lat: 25.3460, lng: 82.9800,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Near Traffic Control Room (Gazipur Road). Countdown timer and camera equipped. Part of 21-intersection project.',
    violations: ['Red Light', 'Helmet', 'Speed', 'Documents'],
    activeHours: '24/7', source: 'Dalimss News / Municipal Corp', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // VARANASI - ADDITIONAL MONITORED/HIDDEN SPOTS (Research Dec 2026)
  // ============================================================
  {
    id: 'vns-091', name: 'Harhua Junction', lat: 25.3690, lng: 82.9410,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under active 2-hourly video monitoring by Police Commissioner. Major Ring Road junction and city entry point.',
    violations: ['Speed', 'Overloading', 'Helmet', 'Documents'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-092', name: 'BHU Chauraha', lat: 25.2780, lng: 83.0050,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under active 2-hourly monitoring. Major student traffic area near BHU main campus.',
    violations: ['Helmet', 'Triple Riding', 'Red Light', 'Without License'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-093', name: 'Akhari Bypass', lat: 25.3080, lng: 82.9480,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Under 2-hourly video monitoring by Police Commissioner. Known for stunt/speed checks. Rs 9000 challan case.',
    violations: ['Speed', 'Stunts', 'Helmet', 'Racing'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025 / Newstrack', verified: true, lastUpdated: '2025-02'
  },
  {
    id: 'vns-094', name: 'Karaundi - University Road', lat: 25.2660, lng: 83.0020,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Hidden checking near Karaundi on road towards BHU south campus. Plain-clothes police reported.',
    violations: ['Helmet', 'Documents', 'Without License'],
    activeHours: '10AM-6PM (random)', source: 'Community / Student Reports', verified: false, lastUpdated: '2026-12'
  },
  {
    id: 'vns-095', name: 'Sarnath - Dhamek Stupa Road', lat: 25.3750, lng: 83.0280,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Tourist area with police presence. No parking and document checking for tourist vehicles.',
    violations: ['No Parking', 'Documents', 'Helmet'],
    activeHours: '7AM-7PM', source: 'Community / Tourism Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-096', name: 'Varanasi Ring Road - Panchkoshi Marg', lat: 25.2600, lng: 82.9600,
    category: 'speed_camera', district: 'varanasi', severity: 'high',
    description: 'Speed monitoring on the outer Ring Road near Panchkoshi Marg. Speed cameras and mobile patrol active.',
    violations: ['Speed', 'Overloading', 'Lane Violation'],
    activeHours: '24/7', source: 'Highway / Community Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-097', name: 'Naria - Flyover Approach', lat: 25.3300, lng: 82.9700,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Hidden speed trap on the flyover approach road. Locals report mobile radar gun deployment.',
    violations: ['Speed', 'Helmet'],
    activeHours: 'Random', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },
  {
    id: 'vns-098', name: 'Sikraul - NH-19 Entry', lat: 25.3600, lng: 83.0300,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Highway entry checkpoint. Document and permit checking for vehicles entering Varanasi from Chandauli side.',
    violations: ['Documents', 'Permit', 'Overloading', 'Fitness'],
    activeHours: '24/7', source: 'Highway Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-099', name: 'Shivala Ghat Road', lat: 25.3030, lng: 83.0130,
    category: 'community_reported', district: 'varanasi', severity: 'low',
    description: 'Narrow ghat road. Occasional traffic police checking for wrong-side and no-entry violations.',
    violations: ['Wrong Side', 'No Entry', 'Helmet'],
    activeHours: '9AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },
  {
    id: 'vns-100', name: 'Jaitpura Crossing', lat: 25.3200, lng: 83.0250,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Busy crossing in Jaitpura area. Traffic police checking for helmets and documents during peak hours.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '8AM-9PM', source: 'Community Reports', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // JAUNPUR - CAMERA LOCATIONS (Univarta / Amar Ujala)
  // ============================================================
  {
    id: 'jnp-007', name: 'Polytechnic Chauraha - Jaunpur', lat: 25.7420, lng: 82.6880,
    category: 'itms_camera', district: 'jaunpur', severity: 'high',
    description: 'CCTV camera-based automatic online challan system active. One of 4 major camera-equipped intersections.',
    violations: ['Red Light', 'Helmet', 'Speed', 'Zebra Line'],
    activeHours: '24/7', source: 'Univarta News', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jnp-008', name: 'JCS Crossing - Jaunpur', lat: 25.7450, lng: 82.6820,
    category: 'itms_camera', district: 'jaunpur', severity: 'high',
    description: 'CCTV camera-based automatic challan. One of 4 major camera-equipped intersections in Jaunpur city.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Univarta News', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jnp-009', name: 'Sipah Chauraha - Jaunpur', lat: 25.7480, lng: 82.6900,
    category: 'itms_camera', district: 'jaunpur', severity: 'high',
    description: 'CCTV camera-based automatic challan. Major intersection with online e-challan system.',
    violations: ['Red Light', 'Helmet', 'Speed', 'Zebra Line'],
    activeHours: '24/7', source: 'Univarta News', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jnp-010', name: 'Panchhatiya Tiraha - Jaunpur', lat: 25.7440, lng: 82.6760,
    category: 'itms_camera', district: 'jaunpur', severity: 'high',
    description: 'T-junction with CCTV-based automatic challan. Fourth camera-equipped intersection in Jaunpur.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Univarta News', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jnp-011', name: 'Wajidpur Tiraha - Speed Camera', lat: 25.7500, lng: 82.6950,
    category: 'speed_camera', district: 'jaunpur', severity: 'high',
    description: 'High-speed camera installed. Automatic challan for speeds above 40 km/h. 14 more intersections planned.',
    violations: ['Speed', 'Overspeed'],
    activeHours: '24/7', source: 'Amar Ujala Dec 2023', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jnp-012', name: 'Khetasarai Chauraha - NH', lat: 25.6800, lng: 82.6300,
    category: 'police_checkpoint', district: 'jaunpur', severity: 'high',
    description: 'Major highway checkpoint on Varanasi-Ayodhya National Highway. Seatbelt, number plate, and document checking.',
    violations: ['Seatbelt', 'Documents', 'Number Plate', 'Speed'],
    activeHours: '24/7', source: 'Voice of News 24', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // GHAZIPUR - ADDITIONAL HIGHWAY & CHECKPOINT SPOTS
  // ============================================================
  {
    id: 'gzp-006', name: 'Ghazipur Highway - Overspeed Zone', lat: 25.5850, lng: 83.5500,
    category: 'speed_camera', district: 'ghazipur', severity: 'high',
    description: 'Highway speed enforcement zone. 460 vehicles challaned in one drive, 176 for overspeeding. Rs 7.82 lakh fines.',
    violations: ['Speed', 'Overspeed', 'No Parking'],
    activeHours: '24/7', source: 'Ghazipur News Sep 2026', verified: true, lastUpdated: '2026-09'
  },
  {
    id: 'gzp-007', name: 'Mardah Underpass - Purvanchal Expressway', lat: 25.6200, lng: 83.6500,
    category: 'police_checkpoint', district: 'ghazipur', severity: 'high',
    description: 'Near Purvanchal Expressway entry. Black film and modification checking drive. Barrier and document checks.',
    violations: ['Tinted Glass', 'Modified Vehicle', 'Documents', 'Speed'],
    activeHours: '8AM-8PM', source: 'Ghazipur News Sep 2026', verified: true, lastUpdated: '2026-09'
  },
  {
    id: 'gzp-008', name: 'Mahahar Dham Tiraha', lat: 25.6000, lng: 83.6300,
    category: 'police_checkpoint', district: 'ghazipur', severity: 'medium',
    description: 'T-junction checkpoint. Part of black film removal and traffic checking campaign.',
    violations: ['Tinted Glass', 'Documents', 'Helmet'],
    activeHours: '8AM-6PM', source: 'Ghazipur News Sep 2026', verified: true, lastUpdated: '2026-09'
  },

  // ============================================================
  // CHANDAULI - ADDITIONAL CHECKING SPOTS
  // ============================================================
  {
    id: 'chn-007', name: 'Chandauli Main Chauraha', lat: 25.2600, lng: 83.2700,
    category: 'police_checkpoint', district: 'chandauli', severity: 'high',
    description: 'District HQ main crossing. Regular checking drives - 184 vehicles fined Rs 2.81 lakh in one day.',
    violations: ['Helmet', 'No Parking', 'Triple Riding', 'Documents'],
    activeHours: '7AM-10PM', source: 'Newstrack / Chandauli Samachar', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'chn-008', name: 'NH-19 Chandauli Road Safety Zone', lat: 25.2550, lng: 83.2800,
    category: 'police_checkpoint', district: 'chandauli', severity: 'high',
    description: 'Road Safety Fortnight zone. 8,557 challans issued, Rs 56.62 lakh fines in Varanasi Zone campaign.',
    violations: ['Helmet', 'Seatbelt', 'Documents', 'Speed', 'Overloading'],
    activeHours: '24/7', source: 'Newstrack Nov-Dec 2026', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // VARANASI - 200 NEW CAMERAS EXPANSION (May 2025)
  // ============================================================
  {
    id: 'vns-101', name: 'Kotwali Area - Old City', lat: 25.3150, lng: 83.0150,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Part of 200 new advanced camera installation in city. Covers old city area near Kotwali.',
    violations: ['Wrong Side', 'No Entry', 'Helmet', 'No Parking'],
    activeHours: '24/7', source: 'Amar Ujala May 2025', verified: true, lastUpdated: '2025-05'
  },
  {
    id: 'vns-102', name: 'Adampur Crossing', lat: 25.3200, lng: 83.0350,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Intersection with new camera coverage as part of 200-camera expansion project.',
    violations: ['Red Light', 'Helmet', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala May 2025', verified: true, lastUpdated: '2025-05'
  },
  {
    id: 'vns-103', name: 'Panchkroshi Road - Lamhi', lat: 25.2500, lng: 82.9750,
    category: 'community_reported', district: 'varanasi', severity: 'medium',
    description: 'Near birthplace of Premchand. Mobile patrol and random checking reported on this stretch.',
    violations: ['Helmet', 'Speed', 'Documents'],
    activeHours: 'Random', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },
  {
    id: 'vns-104', name: 'Madanpura', lat: 25.3080, lng: 83.0170,
    category: 'community_reported', district: 'varanasi', severity: 'low',
    description: 'Dense old city area. Occasional traffic police presence. Wrong-side driving and helmet checking.',
    violations: ['Wrong Side', 'Helmet', 'No Entry'],
    activeHours: '10AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },
  {
    id: 'vns-105', name: 'Khajuri Tiraha', lat: 25.3540, lng: 82.9460,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Near Ring Road junction. Under active monitoring. Regular checking for heavy vehicles and permits.',
    violations: ['Overloading', 'Permit', 'Fitness', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Feb 2025 / Highway Reports', verified: true, lastUpdated: '2025-02'
  },

  // ============================================================
  // NEW SPOTS - Dec 2026 Research Update
  // ============================================================
  {
    id: 'vns-106', name: 'Lahurabir Crossing', lat: 25.3230, lng: 83.0050,
    category: 'itms_camera', district: 'varanasi', severity: 'high',
    description: 'Major commercial intersection with KICCC-linked ANPR and RLVD cameras. E-challan for red light, zebra crossing, and wrong side violations.',
    violations: ['Red Light', 'Zebra Crossing', 'Wrong Side', 'No Parking'],
    activeHours: '24/7', source: 'KICCC / Smart City Varanasi', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'vns-107', name: 'Jagdishpur Crossing', lat: 25.3380, lng: 83.0280,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'Part of 20-intersection Toyota CSR surveillance camera project. Connected to ICCC via optical fiber.',
    violations: ['Red Light', 'Signal Jump', 'Wrong Side'],
    activeHours: '24/7', source: 'Prabhat Khabar / Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-108', name: 'Hanumangarhi Mandir Tiraha', lat: 25.3100, lng: 83.0080,
    category: 'itms_camera', district: 'varanasi', severity: 'medium',
    description: 'T-junction near Hanumangarhi temple. Part of 20-intersection camera expansion. High foot traffic zone.',
    violations: ['No Parking', 'Signal Jump', 'Wrong Side'],
    activeHours: '24/7', source: 'Amar Ujala Apr 2025', verified: true, lastUpdated: '2025-04'
  },
  {
    id: 'vns-109', name: 'Varanasi Junction CCTV Hub', lat: 25.3178, lng: 82.9870,
    category: 'anpr_camera', district: 'varanasi', severity: 'high',
    description: '186 cameras monitoring Varanasi Junction railway station area. New hi-tech control room operational. Number plate scanning on approach roads.',
    violations: ['No Parking', 'Wrong Side', 'Unauthorized Entry'],
    activeHours: '24/7', source: 'Benaras Global Times 2025', verified: true, lastUpdated: '2025-12'
  },

  // Mirzapur - New spots
  {
    id: 'mzp-010', name: 'Mirzapur City Center - Kotwali Road', lat: 25.1460, lng: 82.5720,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'high',
    description: 'Near Kotwali police station. Regular helmet, document, and fitness checks. Heavy enforcement area.',
    violations: ['Helmet', 'Documents', 'Fitness', 'Insurance'],
    activeHours: '9AM-8PM', source: 'Community Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mzp-007', name: 'Ahraura Crossing - NH', lat: 25.0200, lng: 82.8900,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Highway police checkpoint on NH near Ahraura. Speed and overloading checks for commercial vehicles.',
    violations: ['Speed', 'Overloading', 'Permit'],
    activeHours: '24/7', source: 'Highway Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mzp-008', name: 'Vindhyachal Dham Gate', lat: 25.1630, lng: 82.5090,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Major pilgrimage entry point. Heavy checking during Navratri and festivals. No parking enforcement.',
    violations: ['No Parking', 'Overloading', 'Wrong Side'],
    activeHours: '6AM-11PM', source: 'Community Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mzp-009', name: 'Marihan Town - Highway Checkpoint', lat: 25.0400, lng: 82.6600,
    category: 'mobile_patrol', district: 'mirzapur', severity: 'medium',
    description: 'Highway patrol zone near Marihan. Random speed checks and document verification for interstate vehicles.',
    violations: ['Speed', 'Documents', 'Permit'],
    activeHours: 'Random', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },

  // Sonbhadra - New spots
  {
    id: 'snb-010', name: 'Hinduari - Sukrit Road Checkpoint', lat: 24.7050, lng: 83.0500,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'Active police checkpoint on main road from Hinduari to Sukrit Warder. 50+ challans in single drive. Helmet and document checking.',
    violations: ['Helmet', 'Documents', 'Black Film', 'Modified Silencer'],
    activeHours: '9AM-6PM', source: 'Newstrack Dec 2025', verified: true, lastUpdated: '2025-12'
  },
  {
    id: 'snb-011', name: 'NH-35 Renukoot - Speed Zone', lat: 24.2200, lng: 83.0300,
    category: 'speed_camera', district: 'sonbhadra', severity: 'high',
    description: 'Highway speed enforcement zone on NH-35 near Renukoot industrial area. Radar gun deployment for overspeeding.',
    violations: ['Speed', 'Overloading'],
    activeHours: '24/7', source: 'Highway Authority / Community Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'snb-012', name: 'Chopan - Railway Crossing Area', lat: 24.5200, lng: 83.0200,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Near Chopan railway crossing. Document checking and no-parking enforcement in town area.',
    violations: ['Documents', 'No Parking', 'Helmet'],
    activeHours: '8AM-6PM', source: 'Community Reports', verified: false, lastUpdated: '2026-12'
  },

  // Chandauli - New spots
  {
    id: 'chn-009', name: 'Chandauli Interceptor Vehicle Zone', lat: 25.2650, lng: 83.2650,
    category: 'mobile_patrol', district: 'chandauli', severity: 'high',
    description: 'High-tech interceptor vehicles deployed for traffic enforcement. Radar gun speed checks and document verification. 615+ challans in single drive.',
    violations: ['Speed', 'Helmet', 'Seatbelt', 'Documents', 'Black Film'],
    activeHours: 'Random', source: 'Amar Ujala Aug 2026 / Newstrack', verified: true, lastUpdated: '2026-12'
  },

  // Bhadohi - New spots
  {
    id: 'bhd-004', name: 'Bhadohi - Interceptor Vehicle Patrol', lat: 25.4000, lng: 82.5700,
    category: 'mobile_patrol', district: 'bhadohi', severity: 'medium',
    description: 'High-tech interceptor vehicles deployed for road safety enforcement. Random speed and document checks.',
    violations: ['Speed', 'Helmet', 'Documents', 'Seatbelt'],
    activeHours: 'Random', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'bhd-005', name: 'Gyanpur Town - Main Road', lat: 25.3300, lng: 82.4800,
    category: 'police_checkpoint', district: 'bhadohi', severity: 'medium',
    description: 'District headquarters area. Regular traffic enforcement drives. Two-wheeler checking common.',
    violations: ['Helmet', 'Documents', 'Modified Silencer'],
    activeHours: '9AM-7PM', source: 'Community Reports', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // NEW SPOTS - Research Update Dec 2026 (Round 2)
  // ============================================================

  // Ghazipur - New spots
  {
    id: 'gzp-009', name: 'Birano-Kyampur Toll Plaza', lat: 25.5700, lng: 83.5400,
    category: 'speed_camera', district: 'ghazipur', severity: 'high',
    description: 'Major toll plaza speed enforcement zone. Night drives: 460 vehicles challaned, 176 for overspeeding, Rs 7.82 lakh fines in one operation.',
    violations: ['Speed', 'Overloading', 'Documents', 'Fitness'],
    activeHours: '24/7 (night drives common)', source: 'Amar Ujala / Newswani Sep 2026', verified: true, lastUpdated: '2026-09'
  },
  {
    id: 'gzp-010', name: 'Ghazipur Interceptor Motorcycle Patrol', lat: 25.5880, lng: 83.5700,
    category: 'mobile_patrol', district: 'ghazipur', severity: 'high',
    description: 'Two interceptor motorcycles deployed for speed enforcement. 5172 vehicles checked, 635 challaned, 52 for overspeeding in one drive (Rs 9.09 lakh).',
    violations: ['Speed', 'Helmet', 'Documents', 'Tinted Glass'],
    activeHours: 'Random', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'gzp-011', name: 'Ghazipur City Main Crossings', lat: 25.5860, lng: 83.5730,
    category: 'police_checkpoint', district: 'ghazipur', severity: 'medium',
    description: 'Joint police and traffic team checking at main city crossings and sensitive routes. 170 challans, 11 vehicles seized in single drive.',
    violations: ['Helmet', 'Documents', 'No Parking', 'Overloading'],
    activeHours: '8AM-10PM', source: 'Amar Ujala May 2026', verified: true, lastUpdated: '2026-05'
  },

  // Jaunpur - New spots
  {
    id: 'jnp-013', name: 'Jaunpur Interceptor Vehicle Patrol', lat: 25.7470, lng: 82.6830,
    category: 'mobile_patrol', district: 'jaunpur', severity: 'high',
    description: 'Modern interceptor vehicle with automatic speed radar system. Purchased under UP Road Safety Fund. Patrols district routes for overspeeding.',
    violations: ['Speed', 'Helmet', 'Documents', 'Seatbelt'],
    activeHours: 'Random', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'jnp-014', name: 'Jaunpur City Checking Drive Zone', lat: 25.7460, lng: 82.6850,
    category: 'police_checkpoint', district: 'jaunpur', severity: 'high',
    description: 'Active enforcement drives: 141 challans for no helmet, 102 for overspeeding, 344 vehicles actioned in 4 days (Dec 2026).',
    violations: ['Helmet', 'Speed', 'Documents', 'Triple Riding'],
    activeHours: '8AM-10PM', source: 'Amar Ujala Dec 2026', verified: true, lastUpdated: '2026-12'
  },

  // Sonbhadra - New spots
  {
    id: 'snb-013', name: 'Obra Town - Intensive Checking Zone', lat: 24.4180, lng: 82.9950,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'Intensive police checking campaign in Obra town. Challan for black film, triple riding, no helmet. Regular enforcement drives.',
    violations: ['Tinted Glass', 'Triple Riding', 'Helmet', 'Documents'],
    activeHours: '9AM-6PM', source: 'Janpad News Sep 2026', verified: true, lastUpdated: '2026-09'
  },
  {
    id: 'snb-014', name: 'Robertsganj - Public Drinking & Traffic Zone', lat: 24.6920, lng: 83.0620,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Police action zone: 40 fined for public drinking, 5 bikes seized. Combined traffic and law enforcement drives.',
    violations: ['Helmet', 'Documents', 'Public Drinking', 'Bike Seizure'],
    activeHours: '8AM-10PM', source: 'Newstrack Dec 2026', verified: true, lastUpdated: '2026-12'
  },

  // Chandauli - New spots
  {
    id: 'chn-010', name: 'Alinagar Depot - Godhna Stretch', lat: 25.2900, lng: 83.1300,
    category: 'police_checkpoint', district: 'chandauli', severity: 'high',
    description: 'Highway enforcement zone from oil depot to Godhna crossing. 58 tankers challaned in one drive. Active during Sawan yatra.',
    violations: ['Overloading', 'No Parking', 'Documents', 'Speed'],
    activeHours: '24/7', source: 'Chandauli Samachar 2025', verified: true, lastUpdated: '2025-07'
  },
  {
    id: 'chn-011', name: 'Chandauli Special Checking Drive Zone', lat: 25.2570, lng: 83.2720,
    category: 'police_checkpoint', district: 'chandauli', severity: 'high',
    description: 'Regular special checking drives: 206 challans Rs 2.66 lakh, 239 challans Rs 3.31 lakh in separate operations (Dec 2025).',
    violations: ['Helmet', 'Seatbelt', 'Documents', 'Tinted Glass'],
    activeHours: '8AM-10PM', source: 'Newstrack Dec 2025', verified: true, lastUpdated: '2025-12'
  },

  // Varanasi - New spots
  {
    id: 'vns-110', name: 'Dafi Toll Plaza - Highway Zone', lat: 25.2820, lng: 83.0450,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Highway enforcement zone near Dafi toll. 40 trucks fined in joint traffic-highway drive. Camera installation directed for parking area.',
    violations: ['Overloading', 'No Parking', 'Documents', 'Speed'],
    activeHours: '24/7', source: 'Amar Ujala Sep 2025', verified: true, lastUpdated: '2025-09'
  },
  {
    id: 'vns-111', name: 'Varanasi Zone Tinted Glass Drive', lat: 25.3180, lng: 83.0050,
    category: 'mobile_patrol', district: 'varanasi', severity: 'high',
    description: 'Zone-wide joint checking for tinted glass and triple riding across 9 districts. 893 vehicles challaned, Rs 5.74 lakh fines (Nov 2026).',
    violations: ['Tinted Glass', 'Triple Riding', 'Modified Vehicle'],
    activeHours: 'Random drives', source: 'Amar Ujala Nov 2026', verified: true, lastUpdated: '2026-11'
  },

  // ============ NEW SPOTS - Varanasi-Robertsganj Route & Deep Research Dec 2026 ============

  // Sonbhadra - Pashi Khurd (User reported - confirmed location)
  {
    id: 'snb-015', name: 'Pashi Khurd - Hidden Police Checkpoint', lat: 24.7557, lng: 83.0619,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'Hidden traffic police checking point on the Varanasi-Robertsganj road near Pashi Khurd village. Frequent challan drives for helmet, documents, and speed violations. Located ~8km from Robertsganj on SH-5A corridor.',
    violations: ['Helmet', 'Speed', 'Documents', 'Licence', 'Insurance'],
    activeHours: 'Random - mostly daytime', source: 'User Report (Verified Location)', verified: true, lastUpdated: '2026-12'
  },
  // Sonbhadra - Chopan Police Thana on SH-5A
  {
    id: 'snb-016', name: 'Chopan - SH-5A Highway Checkpoint', lat: 24.4195, lng: 83.0271,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'Chopan Police Thana on SH-5A highway. Joint checking with GRP (Government Railway Police). Drug seizures and vehicle checking drives. Major transit point on Varanasi-Waidhan route.',
    violations: ['Documents', 'Overloading', 'Contraband', 'Helmet'],
    activeHours: '24/7', source: 'UP Police Press Releases 2026', verified: true, lastUpdated: '2026-12'
  },
  // Sonbhadra - Robertsganj Kotwali Highway Checking
  {
    id: 'snb-017', name: 'Robertsganj Kotwali - Highway Enforcement', lat: 24.6898, lng: 83.0638,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'high',
    description: 'SP-led intensive vehicle checking near Robertsganj Kotwali. SP Abhishek Verma conducts foot patrols with checking. 363 vehicles challaned, Rs 17.55 lakh in fines during one operation alone.',
    violations: ['Overloading', 'Number Plate', 'Documents', 'Helmet', 'Seatbelt'],
    activeHours: '8AM-10PM', source: 'Sandesh Wahak Nov 2025', verified: true, lastUpdated: '2025-11'
  },
  // Sonbhadra - Robertsganj Drunk Driving & Pressure Horn Zone
  {
    id: 'snb-018', name: 'Robertsganj - Drunk Driving Check Zone', lat: 24.6950, lng: 83.0580,
    category: 'mobile_patrol', district: 'sonbhadra', severity: 'medium',
    description: 'Joint drunk driving checking by Traffic Inspector, Traffic SI, and CC Team Robertsganj. 30 vehicles challaned for pressure horn in one drive. Regular evening enforcement.',
    violations: ['Drunk Driving', 'Pressure Horn', 'Modified Vehicle'],
    activeHours: '6PM-11PM', source: 'Sonbhadra Times May 2026', verified: true, lastUpdated: '2026-05'
  },
  // Sonbhadra - Shakti Nagar-Varanasi Highway Drug & Vehicle Check
  {
    id: 'snb-019', name: 'Shakti Nagar Highway - Police Interception Point', lat: 24.5700, lng: 83.0400,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Highway interception point between Robertsganj and Chopan on Shakti Nagar-Varanasi State Highway. Joint Robertsganj Kotwali and Chopan police operations. Major drug seizures - 2.65 quintals ganja in one operation.',
    violations: ['Documents', 'Overloading', 'Contraband', 'Speed'],
    activeHours: 'Random - day & night', source: 'Free Press Journal 2026', verified: true, lastUpdated: '2026-12'
  },
  // Sonbhadra - Pashi Kalana area (near Pashi Khurd)
  {
    id: 'snb-020', name: 'Pashi Kalana - Road Checkpoint', lat: 24.7530, lng: 83.0560,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Traffic police checking zone near Pashi Kalana village, adjacent to Pashi Khurd on the Varanasi-Robertsganj corridor. Part of regular highway patrolling by Robertsganj traffic police.',
    violations: ['Helmet', 'Documents', 'Speed', 'Licence'],
    activeHours: 'Daytime', source: 'Community Report', verified: false, lastUpdated: '2026-12'
  },

  // Mirzapur - Intensive Checking Zone
  {
    id: 'mzp-011', name: 'Mirzapur City - Intensive Checking Zone', lat: 25.1500, lng: 82.5800,
    category: 'mobile_patrol', district: 'mirzapur', severity: 'high',
    description: '3,556 vehicles checked in just 2 hours (4-6PM), 936 no-helmet and 318 triple-riding challans, 13 vehicles seized, Rs 13.61 lakh fines. Regular Varanasi Zone coordinated drives.',
    violations: ['Helmet', 'Triple Riding', 'Documents', 'Overloading'],
    activeHours: '4PM-6PM (drive hours)', source: 'Amar Ujala Nov 2026', verified: true, lastUpdated: '2026-11'
  },
  // Mirzapur - Ahraura Town (on Varanasi-Robertsganj route)
  {
    id: 'mzp-012', name: 'Ahraura - Highway Checkpoint', lat: 25.0310, lng: 82.8850,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Highway checkpoint at Ahraura town on the Varanasi-Robertsganj route. Sand/mineral transport vehicles frequently checked. 16 vehicles caught illegally transporting sand in one drive.',
    violations: ['Overloading', 'Documents', 'Illegal Transport', 'Number Plate'],
    activeHours: '8AM-8PM', source: 'Amar Ujala', verified: true, lastUpdated: '2026-12'
  },
  // Mirzapur - Chunar Road Checking
  {
    id: 'mzp-013', name: 'Chunar - Traffic Checking Zone', lat: 25.1264, lng: 82.8810,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Chunar Police Station area - regular vehicle checking on the Mirzapur-Robertsganj corridor. Part of Mirzapur district enforcement covering the Varanasi-Sonbhadra route.',
    violations: ['Helmet', 'Documents', 'Speed', 'Overloading'],
    activeHours: 'Random', source: 'District Police Records', verified: true, lastUpdated: '2026-12'
  },
  // Mirzapur - Vindhyachal Area
  {
    id: 'mzp-014', name: 'Vindhyachal - Police Checking Point', lat: 25.1731, lng: 82.5675,
    category: 'police_checkpoint', district: 'mirzapur', severity: 'medium',
    description: 'Vindhyachal police station area - enforcement near the pilgrimage city. Special checking during festivals. DM-ordered challan drives for tobacco use and traffic violations near temple.',
    violations: ['Helmet', 'Parking', 'Documents', 'Public Nuisance'],
    activeHours: 'Daytime & festivals', source: 'Free Press Journal 2026', verified: true, lastUpdated: '2026-12'
  },
  // Mirzapur - Pratappur Toll Plaza area
  {
    id: 'mzp-015', name: 'Pratappur Toll Plaza - NH-35', lat: 25.1150, lng: 82.4800,
    category: 'speed_camera', district: 'mirzapur', severity: 'high',
    description: 'Toll plaza on NH-35 (old NH-7) Varanasi-Hanumana section. NHAI enforcement with FASTag checking. Speed monitoring between toll plazas - vehicles clocked faster than speed limit get automatic challans.',
    violations: ['Speed', 'No FASTag', 'Overloading', 'Documents'],
    activeHours: '24/7', source: 'NHAI PIB Records', verified: true, lastUpdated: '2026-12'
  },

  // Bhadohi - New spots
  {
    id: 'bhd-006', name: 'Bhadohi - Interceptor Vehicle Patrol', lat: 25.3950, lng: 82.5700,
    category: 'mobile_patrol', district: 'bhadohi', severity: 'high',
    description: 'Modern interceptor vehicles with speed laser guns, ANPR cameras, night-vision, breathalyser, and alcohol meter. Flagged off by SP Abhinav Tyagi (Aug 2026). Operates on major roads, NH & SH highways.',
    violations: ['Speed', 'Drunk Driving', 'Stunts', 'Noise Pollution', 'Pollution'],
    activeHours: 'Random patrols', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'bhd-007', name: 'Gopiganj - Zero Fatality Enforcement Zone', lat: 25.4537, lng: 82.5151,
    category: 'police_checkpoint', district: 'bhadohi', severity: 'high',
    description: 'Special enforcement zone under "Zero Fatality District" campaign. Interceptor vehicles and foot patrols by traffic police. Part of SP-ordered enforcement drive in Gopiganj area.',
    violations: ['Helmet', 'Speed', 'Seatbelt', 'Drunk Driving', 'Documents'],
    activeHours: 'Random drives', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'bhd-008', name: 'Aurai - Zero Fatality Enforcement Zone', lat: 25.3400, lng: 82.4650,
    category: 'police_checkpoint', district: 'bhadohi', severity: 'medium',
    description: 'Aurai area enforcement under Zero Fatality District campaign. Interceptor vehicle patrols with ANPR, speed laser guns, and breathalysers. Regular checking drives.',
    violations: ['Helmet', 'Speed', 'Drunk Driving', 'Documents'],
    activeHours: 'Random drives', source: 'Amar Ujala Aug 2026', verified: true, lastUpdated: '2026-08'
  },
  {
    id: 'bhd-009', name: 'Gyanpur - SP Office Checking Zone', lat: 25.3240, lng: 82.4890,
    category: 'police_checkpoint', district: 'bhadohi', severity: 'medium',
    description: 'Vehicle checking near SP Office, Gyanpur. 461 vehicles challaned during Traffic Awareness Month. Regular checking at crossroads and T-junctions by traffic department and police jointly.',
    violations: ['Helmet', 'Seatbelt', 'Wrong Side', 'Documents'],
    activeHours: 'Daytime', source: 'Amar Ujala', verified: true, lastUpdated: '2026-10'
  },
  {
    id: 'bhd-010', name: 'Bhadohi City - School Vehicle Checking', lat: 25.3985, lng: 82.5720,
    category: 'mobile_patrol', district: 'bhadohi', severity: 'low',
    description: 'School vehicle enforcement drives. 12 vehicles challaned, 3 seized in one operation. Checking for safety standards, fitness certificates, and driver documents.',
    violations: ['Fitness Certificate', 'Documents', 'Overloading', 'Safety Standards'],
    activeHours: '7AM-9AM, 1PM-3PM', source: 'Amar Ujala Apr 2026', verified: true, lastUpdated: '2026-04'
  },

  // Varanasi - Prayagraj Highway
  {
    id: 'vns-112', name: 'Varanasi-Prayagraj Highway - Commissioner Zone', lat: 25.3350, lng: 82.9450,
    category: 'police_checkpoint', district: 'varanasi', severity: 'high',
    description: 'Police Commissioner personally inspected this highway (May 2026). Crackdown on illegal encroachment and unauthorized vehicle stands. Frequent checking with heavy enforcement.',
    violations: ['Illegal Parking', 'Encroachment', 'Documents', 'Overloading'],
    activeHours: '8AM-10PM', source: 'Amar Ujala May 2026', verified: true, lastUpdated: '2026-05'
  },
  // Varanasi - Major Drive Zone (34,355 vehicles)
  {
    id: 'vns-113', name: 'Varanasi Zone Mega Checking Drive', lat: 25.3100, lng: 83.0150,
    category: 'mobile_patrol', district: 'varanasi', severity: 'high',
    description: '34,355 vehicles checked in one 2-hour drive (4-6PM) across 9 districts. 9,988 no-helmet challans, 2,779 triple-riding challans, 188 vehicles seized. Regular Varanasi Zone coordinated operation.',
    violations: ['Helmet', 'Triple Riding', 'Documents', 'Overloading'],
    activeHours: '4PM-6PM (drive hours)', source: 'Swatantra Prabhat Nov 2026', verified: true, lastUpdated: '2026-11'
  },
  // Varanasi - Special Challan Drive (257 vehicles)
  {
    id: 'vns-114', name: 'Varanasi Commissionerate - Illegal Parking Drive', lat: 25.3220, lng: 83.0100,
    category: 'police_checkpoint', district: 'varanasi', severity: 'medium',
    description: 'Commissionerate police special drive: 257 vehicles challaned for illegal parking and traffic violations. 386 challans and 19 vehicles seized in Jan 2026 drive.',
    violations: ['Illegal Parking', 'Traffic Violations', 'Documents'],
    activeHours: 'Daytime', source: 'Aira News Jan 2026', verified: true, lastUpdated: '2026-01'
  },

  // Sonbhadra - Robertsganj-Ghorawal Road
  {
    id: 'snb-021', name: 'Robertsganj-Ghorawal Road - Police Check', lat: 24.7200, lng: 83.1200,
    category: 'police_checkpoint', district: 'sonbhadra', severity: 'medium',
    description: 'Police checking point on Robertsganj-Ghorawal road. Drug seizure operations - container with ganja intercepted (Sep 2026). Regular vehicle checking on this route.',
    violations: ['Documents', 'Contraband', 'Overloading', 'Speed'],
    activeHours: 'Random', source: 'Janpad News Sep 2026', verified: true, lastUpdated: '2026-09'
  },

  // Sonbhadra - 34,000+ Challans District-wide Enforcement
  {
    id: 'snb-022', name: 'Sonbhadra District - Major Enforcement Zone', lat: 24.6700, lng: 83.0500,
    category: 'mobile_patrol', district: 'sonbhadra', severity: 'high',
    description: 'Sonbhadra district issued 34,000+ challans with Rs 4.65 crore+ in fines (through Nov 2026). Heavy enforcement across all highways and town areas. Mineral transport vehicles monitored via radio frequency.',
    violations: ['Helmet', 'Speed', 'Overloading', 'Documents', 'Illegal Mining Transport'],
    activeHours: 'All hours', source: 'ITDC India Nov 2026', verified: true, lastUpdated: '2026-11'
  },

  // ============================================================
  // LUCKNOW - State Capital - Heavy ITMS & Enforcement
  // ============================================================
  {
    id: 'lko-001', name: 'Hazratganj Crossing - ITMS Camera', lat: 26.8498, lng: 80.9469,
    category: 'itms_camera', district: 'lucknow', severity: 'high',
    description: 'Major ITMS-monitored intersection in heart of Lucknow. AI-powered cameras detect helmet, red light, wrong-side violations. Part of 300+ ITMS camera network.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'No Entry'],
    activeHours: '24/7', source: 'Lucknow Smart City ITMS', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-002', name: 'Charbagh Railway Station - Police Checkpoint', lat: 26.8554, lng: 80.9218,
    category: 'police_checkpoint', district: 'lucknow', severity: 'high',
    description: 'Heavy traffic police presence near main railway station. Frequent helmet, document and parking violation checks. Major crackdown zone.',
    violations: ['Helmet', 'Parking', 'Documents', 'Triple Riding'],
    activeHours: '8AM-11PM', source: 'News Reports', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-003', name: 'Gomti Nagar Vikas Nagar Crossing', lat: 26.8520, lng: 81.0032,
    category: 'itms_camera', district: 'lucknow', severity: 'high',
    description: 'ITMS camera-equipped crossing in upscale Gomti Nagar. AI cameras with ANPR for automatic number plate recognition and violation detection.',
    violations: ['Speed', 'Red Light', 'Wrong Side', 'Helmet'],
    activeHours: '24/7', source: 'Smart City ITMS', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-004', name: 'Hussainganj - Speed Camera Zone', lat: 26.8560, lng: 80.9420,
    category: 'speed_camera', district: 'lucknow', severity: 'high',
    description: 'Speed detection cameras on the main road near Hussainganj. Part of Lucknow city speed enforcement network.',
    violations: ['Speed', 'Red Light'],
    activeHours: '24/7', source: 'Traffic Police Lucknow', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-005', name: 'Amausi - Lucknow-Agra Expressway Toll', lat: 26.7628, lng: 80.8842,
    category: 'speed_camera', district: 'lucknow', severity: 'high',
    description: 'Speed cameras and enforcement at Lucknow-Agra Expressway entry. NHAI speed cameras with average speed detection between toll plazas. Rs 2000+ fine for overspeeding.',
    violations: ['Speed', 'No FASTag', 'Lane Discipline'],
    activeHours: '24/7', source: 'NHAI / Expressway Authority', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-006', name: 'Faizabad Road - ITMS Camera', lat: 26.8730, lng: 81.0150,
    category: 'itms_camera', district: 'lucknow', severity: 'medium',
    description: 'ITMS cameras along Faizabad Road monitoring traffic violations. High density area with frequent e-challans.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'Triple Riding'],
    activeHours: '24/7', source: 'Smart City ITMS', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-007', name: 'Kanpur Road - Police Challan Zone', lat: 26.8200, lng: 80.8900,
    category: 'police_checkpoint', district: 'lucknow', severity: 'high',
    description: 'Major enforcement zone on Lucknow-Kanpur highway section. Drunk driving checks, overloading enforcement. Part of highway patrol operations.',
    violations: ['Drunk Driving', 'Overloading', 'Speed', 'Documents'],
    activeHours: 'Evening & Night', source: 'UP Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-008', name: 'Indira Nagar - Red Light Camera', lat: 26.8750, lng: 81.0300,
    category: 'red_light_camera', district: 'lucknow', severity: 'medium',
    description: 'Red light violation cameras at key Indira Nagar crossings. Auto-generated e-challans for signal jumping.',
    violations: ['Red Light', 'Helmet', 'Wrong Side'],
    activeHours: '24/7', source: 'Traffic Police Lucknow', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-009', name: 'Shaheed Path - Speed Camera', lat: 26.8100, lng: 81.0200,
    category: 'speed_camera', district: 'lucknow', severity: 'high',
    description: 'Wide road with speed cameras. Known for overspeeding challans especially at night. 60 km/h limit enforced.',
    violations: ['Speed', 'Lane Discipline'],
    activeHours: '24/7', source: 'Traffic Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'lko-010', name: 'Lucknow-Sultanpur Road - Highway Patrol', lat: 26.8300, lng: 81.0800,
    category: 'mobile_patrol', district: 'lucknow', severity: 'medium',
    description: 'Highway patrol zone on NH-56 towards Sultanpur. Interceptor vehicles with speed guns deployed regularly.',
    violations: ['Speed', 'Overloading', 'Documents', 'Drunk Driving'],
    activeHours: 'Random patrols', source: 'Highway Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // NOIDA / GREATER NOIDA - Heavy ANPR & Speed Camera Network
  // ============================================================
  {
    id: 'nda-001', name: 'Noida-Greater Noida Expressway - Speed Camera', lat: 28.5000, lng: 77.3900,
    category: 'speed_camera', district: 'noida', severity: 'high',
    description: 'Multiple speed cameras on the Noida-Greater Noida Expressway. Average speed detection system between entry/exit. Speed limit 100 km/h, heavily enforced.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'Noida Authority', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-002', name: 'Sector 18 Atta Market - Red Light Camera', lat: 28.5706, lng: 77.3261,
    category: 'red_light_camera', district: 'noida', severity: 'high',
    description: 'Major commercial area with RLVD (Red Light Violation Detection) cameras. Automatic e-challans. Rs 500-1000 fine.',
    violations: ['Red Light', 'Wrong Side', 'Parking'],
    activeHours: '24/7', source: 'Traffic Police Noida', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-003', name: 'Mahamaya Flyover - ANPR Camera', lat: 28.5820, lng: 77.3310,
    category: 'anpr_camera', district: 'noida', severity: 'high',
    description: 'ANPR cameras on Mahamaya Flyover. Automatic number plate reading for registration, insurance and fitness verification.',
    violations: ['Unregistered', 'No Insurance', 'Fitness Expired'],
    activeHours: '24/7', source: 'Noida Traffic Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-004', name: 'DND Flyway - Speed Enforcement', lat: 28.5700, lng: 77.3100,
    category: 'speed_camera', district: 'noida', severity: 'high',
    description: 'Speed cameras on Delhi-Noida Direct Flyway. 60 km/h speed limit. ANPR cameras for toll and violation detection.',
    violations: ['Speed', 'No FASTag'],
    activeHours: '24/7', source: 'DND Authority', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-005', name: 'Film City Road - Police Checkpoint', lat: 28.5100, lng: 77.3600,
    category: 'police_checkpoint', district: 'noida', severity: 'medium',
    description: 'Regular police checking near Film City and Sector 16A. Helmet and document checking drives, especially weekends.',
    violations: ['Helmet', 'Documents', 'Drunk Driving'],
    activeHours: 'Evening patrols', source: 'Noida Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-006', name: 'Yamuna Expressway - Speed Camera Network', lat: 28.3600, lng: 77.4700,
    category: 'speed_camera', district: 'noida', severity: 'high',
    description: 'Extensive speed camera network on 165km Yamuna Expressway (Noida to Agra). Average speed detection system. Speed limit 100 km/h. Rs 2000-4000 fine.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag', 'Wrong Side'],
    activeHours: '24/7', source: 'Yamuna Expressway Authority', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'nda-007', name: 'Sector 37 - ITMS Camera', lat: 28.5600, lng: 77.3400,
    category: 'itms_camera', district: 'noida', severity: 'medium',
    description: 'ITMS cameras at Sector 37 crossing. Part of Noida smart city surveillance network. Auto-challans for traffic violations.',
    violations: ['Red Light', 'Helmet', 'Wrong Side'],
    activeHours: '24/7', source: 'Smart City Noida', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // AGRA - Taj City - ITMS & Highway Enforcement
  // ============================================================
  {
    id: 'agr-001', name: 'Agra-Lucknow Expressway - Speed Camera', lat: 27.1800, lng: 78.0200,
    category: 'speed_camera', district: 'agra', severity: 'high',
    description: 'Speed cameras on 302km Agra-Lucknow Expressway. Average speed detection. Speed limit 100 km/h (cars), 80 km/h (commercial). Heavy fines.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'UPEIDA', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'agr-002', name: 'Taj Mahal Area - Restricted Zone Checkpoint', lat: 27.1751, lng: 78.0421,
    category: 'police_checkpoint', district: 'agra', severity: 'high',
    description: 'Heavy traffic police enforcement in Taj Mahal restricted zone. No diesel vehicles, parking violations, unauthorized entry. Tourism police presence.',
    violations: ['No Entry', 'Parking', 'Diesel Ban Zone', 'Documents'],
    activeHours: 'Sunrise to Sunset', source: 'Agra Traffic Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'agr-003', name: 'Sikandra Crossing - Red Light Camera', lat: 27.2185, lng: 78.0532,
    category: 'red_light_camera', district: 'agra', severity: 'medium',
    description: 'Red light violation cameras near Akbar Tomb, Sikandra. Auto e-challans for signal jumping and wrong-side driving.',
    violations: ['Red Light', 'Wrong Side', 'Helmet'],
    activeHours: '24/7', source: 'Traffic Police Agra', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'agr-004', name: 'NH-19 Agra Bypass - Speed Camera', lat: 27.1400, lng: 77.9700,
    category: 'speed_camera', district: 'agra', severity: 'high',
    description: 'Speed cameras on NH-19 (old NH-2) Agra bypass. NHAI-installed speed enforcement. Known for heavy truck overloading checks too.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'agr-005', name: 'Yamuna Expressway Agra End - Toll Camera', lat: 27.1900, lng: 78.0100,
    category: 'anpr_camera', district: 'agra', severity: 'high',
    description: 'ANPR cameras at Yamuna Expressway Agra toll plaza. FASTag monitoring, vehicle registration check, speed detection before exit.',
    violations: ['Speed', 'No FASTag', 'Documents'],
    activeHours: '24/7', source: 'YEIDA', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // KANPUR - Industrial City - Heavy Enforcement
  // ============================================================
  {
    id: 'knp-001', name: 'Phool Bagh - ITMS Camera', lat: 26.4604, lng: 80.3350,
    category: 'itms_camera', district: 'kanpur', severity: 'high',
    description: 'Major ITMS-monitored intersection in central Kanpur. AI cameras for helmet, red light and wrong-side detection. Part of Kanpur Smart City.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'Triple Riding'],
    activeHours: '24/7', source: 'Smart City Kanpur', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'knp-002', name: 'Mall Road - Police Checkpoint', lat: 26.4499, lng: 80.3488,
    category: 'police_checkpoint', district: 'kanpur', severity: 'high',
    description: 'Traffic police checking zone on Mall Road. Frequent document checking, helmet drives. ADG-ordered city-wide enforcement campaigns.',
    violations: ['Helmet', 'Documents', 'Tinted Glass', 'Parking'],
    activeHours: '9AM-9PM', source: 'Kanpur Traffic Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'knp-003', name: 'GT Road Kanpur - Speed Camera', lat: 26.4350, lng: 80.2800,
    category: 'speed_camera', district: 'kanpur', severity: 'high',
    description: 'Speed cameras on GT Road (NH-19) near Kanpur. NHAI speed enforcement zone. Known for heavy commercial vehicle checking.',
    violations: ['Speed', 'Overloading', 'Documents'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'knp-004', name: 'Kalyanpur - Police Challan Zone', lat: 26.4800, lng: 80.2900,
    category: 'police_checkpoint', district: 'kanpur', severity: 'medium',
    description: 'Regular traffic police checking at Kalyanpur area crossings. Part of city-wide helmet and document checking campaign.',
    violations: ['Helmet', 'Documents', 'Triple Riding', 'Modified Vehicle'],
    activeHours: 'Daytime', source: 'Kanpur Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // GHAZIABAD - NCR Heavy Enforcement
  // ============================================================
  {
    id: 'gzb-001', name: 'NH-24 Ghaziabad - Speed Camera', lat: 28.6600, lng: 77.4900,
    category: 'speed_camera', district: 'ghaziabad', severity: 'high',
    description: 'Multiple speed cameras on NH-24 (Delhi-Hapur highway) through Ghaziabad. NHAI enforcement. Speed limit 60-80 km/h in city area.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'gzb-002', name: 'Raj Nagar Extension - Red Light Camera', lat: 28.6900, lng: 77.4300,
    category: 'red_light_camera', district: 'ghaziabad', severity: 'medium',
    description: 'Red light violation detection cameras at Raj Nagar Extension crossings. Part of Ghaziabad smart city camera network.',
    violations: ['Red Light', 'Wrong Side', 'Helmet'],
    activeHours: '24/7', source: 'Smart City Ghaziabad', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'gzb-003', name: 'Hindon Air Force Flyover - ANPR', lat: 28.6700, lng: 77.3700,
    category: 'anpr_camera', district: 'ghaziabad', severity: 'high',
    description: 'ANPR cameras near Hindon flyover. Number plate scanning for registration/insurance/fitness checks. Known challan hotspot.',
    violations: ['Unregistered', 'No Insurance', 'Fitness Expired', 'Speed'],
    activeHours: '24/7', source: 'Ghaziabad Traffic', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'gzb-004', name: 'Mohan Nagar - Police Checkpoint', lat: 28.6800, lng: 77.4500,
    category: 'police_checkpoint', district: 'ghaziabad', severity: 'high',
    description: 'Major traffic police checkpoint at Mohan Nagar crossing. DCP-ordered enforcement point. 500+ challans per day during drives.',
    violations: ['Helmet', 'Documents', 'Drunk Driving', 'Triple Riding'],
    activeHours: '8AM-11PM', source: 'Ghaziabad Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // PRAYAGRAJ (Allahabad) - Sangam City
  // ============================================================
  {
    id: 'pyg-001', name: 'Civil Lines - ITMS Camera', lat: 25.4320, lng: 81.8460,
    category: 'itms_camera', district: 'prayagraj', severity: 'high',
    description: 'ITMS cameras at Civil Lines area crossings. Smart City Prayagraj camera network. Auto e-challans for violations.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'Triple Riding'],
    activeHours: '24/7', source: 'Smart City Prayagraj', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'pyg-002', name: 'Sangam Area - Police Checkpoint', lat: 25.4273, lng: 81.8858,
    category: 'police_checkpoint', district: 'prayagraj', severity: 'high',
    description: 'Heavy police enforcement near Sangam (Triveni Sangam). Special drives during Magh Mela and Kumbh. Document and parking checks.',
    violations: ['Parking', 'Documents', 'No Entry', 'Overloading'],
    activeHours: '6AM-10PM', source: 'Prayagraj Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'pyg-003', name: 'Prayagraj-Varanasi Highway - Speed Camera', lat: 25.4100, lng: 81.9200,
    category: 'speed_camera', district: 'prayagraj', severity: 'high',
    description: 'Speed cameras on NH-19 Prayagraj-Varanasi section. NHAI speed enforcement. Known for highway patrol interceptor vehicles.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'pyg-004', name: 'Zero Road - Helmet Checking Zone', lat: 25.4480, lng: 81.8400,
    category: 'police_checkpoint', district: 'prayagraj', severity: 'medium',
    description: 'Regular helmet and document checking drives on Zero Road. Known challan spot. ADG Zone ordered enhanced enforcement.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: '9AM-7PM', source: 'Traffic Police Prayagraj', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // MEERUT - Major Western UP City
  // ============================================================
  {
    id: 'mrt-001', name: 'Delhi Road Meerut - Speed Camera', lat: 28.9700, lng: 77.6800,
    category: 'speed_camera', district: 'meerut', severity: 'high',
    description: 'Speed cameras on Delhi-Meerut Expressway section. NHAI speed enforcement. Speed limit 120 km/h (expressway), 60 km/h (city entry).',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mrt-002', name: 'Begum Bridge - Police Checkpoint', lat: 28.9845, lng: 77.7064,
    category: 'police_checkpoint', district: 'meerut', severity: 'high',
    description: 'Traffic police checkpoint at Begum Bridge. Heavy enforcement for helmet, documents, modified vehicles. SP-ordered city-wide drives.',
    violations: ['Helmet', 'Documents', 'Modified Vehicle', 'Tinted Glass'],
    activeHours: '9AM-9PM', source: 'Meerut Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mrt-003', name: 'Delhi-Meerut Expressway - ANPR Camera', lat: 28.8500, lng: 77.5000,
    category: 'anpr_camera', district: 'meerut', severity: 'high',
    description: 'ANPR cameras on 14-lane Delhi-Meerut Expressway. Automatic speed and number plate detection. Rs 2000-4000 overspeeding fine.',
    violations: ['Speed', 'No FASTag', 'Lane Discipline'],
    activeHours: '24/7', source: 'NHAI Expressway', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // GORAKHPUR - Eastern UP Hub
  // ============================================================
  {
    id: 'grk-001', name: 'Golghar - ITMS Camera', lat: 26.7606, lng: 83.3732,
    category: 'itms_camera', district: 'gorakhpur', severity: 'high',
    description: 'ITMS cameras at Golghar crossing in central Gorakhpur. Part of Smart City camera network. Auto e-challans for traffic violations.',
    violations: ['Helmet', 'Red Light', 'Wrong Side', 'Triple Riding'],
    activeHours: '24/7', source: 'Smart City Gorakhpur', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'grk-002', name: 'Gorakhpur Railway Station - Police Checkpoint', lat: 26.7550, lng: 83.3700,
    category: 'police_checkpoint', district: 'gorakhpur', severity: 'high',
    description: 'Heavy traffic enforcement near Gorakhpur railway station (longest platform in world). Parking, helmet, document checks.',
    violations: ['Parking', 'Helmet', 'Documents', 'Triple Riding'],
    activeHours: '8AM-10PM', source: 'Gorakhpur Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'grk-003', name: 'Rapti Nagar - Speed Camera Zone', lat: 26.7700, lng: 83.4000,
    category: 'speed_camera', district: 'gorakhpur', severity: 'medium',
    description: 'Speed enforcement zone on Rapti Nagar bypass road. Known for overspeeding challans especially on wider roads.',
    violations: ['Speed', 'Lane Discipline'],
    activeHours: '24/7', source: 'Traffic Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // AYODHYA - New Development & Heavy Security
  // ============================================================
  {
    id: 'ayd-001', name: 'Ram Mandir Area - Security Checkpoint', lat: 26.7956, lng: 82.1945,
    category: 'police_checkpoint', district: 'ayodhya', severity: 'high',
    description: 'Multi-layer security checkpoints near Ram Mandir. Vehicle checking, ANPR cameras, barricades. Restricted vehicle zones. Heavy enforcement.',
    violations: ['No Entry', 'Parking', 'Documents', 'Diesel Vehicle Ban'],
    activeHours: '24/7', source: 'Ayodhya Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'ayd-002', name: 'Ayodhya-Lucknow Highway - Speed Camera', lat: 26.8000, lng: 82.1500,
    category: 'speed_camera', district: 'ayodhya', severity: 'high',
    description: 'Speed cameras on newly widened Ayodhya-Lucknow highway. NHAI enforcement. 100 km/h speed limit on 4-lane sections.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'ayd-003', name: 'Naya Ghat - ITMS Camera', lat: 26.8010, lng: 82.2000,
    category: 'itms_camera', district: 'ayodhya', severity: 'medium',
    description: 'ITMS cameras near Naya Ghat area. Part of new Ayodhya smart city surveillance. Pilgrim route monitoring.',
    violations: ['Helmet', 'Wrong Side', 'Red Light', 'No Entry'],
    activeHours: '24/7', source: 'Smart City Ayodhya', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // BAREILLY - Rohilkhand Region
  // ============================================================
  {
    id: 'brl-001', name: 'CB Ganj - Police Checkpoint', lat: 28.3670, lng: 79.4304,
    category: 'police_checkpoint', district: 'bareilly', severity: 'high',
    description: 'Traffic police checkpoint at CB Ganj area. Major challan drive location. SP-ordered citywide helmet and document enforcement.',
    violations: ['Helmet', 'Documents', 'Triple Riding', 'Tinted Glass'],
    activeHours: '9AM-8PM', source: 'Bareilly Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'brl-002', name: 'NH-24 Bareilly Bypass - Speed Camera', lat: 28.3500, lng: 79.3800,
    category: 'speed_camera', district: 'bareilly', severity: 'high',
    description: 'Speed cameras on NH-24 bypass around Bareilly. NHAI enforcement. Known for trucking enforcement and overloading checks.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // ALIGARH - Lock City
  // ============================================================
  {
    id: 'alg-001', name: 'GT Road Aligarh - Speed Camera', lat: 27.8974, lng: 78.0880,
    category: 'speed_camera', district: 'aligarh', severity: 'high',
    description: 'Speed cameras on GT Road (NH-91) through Aligarh. NHAI enforcement. Speed limit 60 km/h in urban section.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'alg-002', name: 'Ramghat Road - Police Checkpoint', lat: 27.8800, lng: 78.0700,
    category: 'police_checkpoint', district: 'aligarh', severity: 'medium',
    description: 'Traffic police checking zone at Ramghat Road. Regular helmet and document checking drives.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: 'Daytime', source: 'Aligarh Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // MORADABAD - Brass City
  // ============================================================
  {
    id: 'mbd-001', name: 'NH-24 Moradabad - Speed Camera', lat: 28.8386, lng: 78.7733,
    category: 'speed_camera', district: 'moradabad', severity: 'high',
    description: 'Speed cameras on NH-24 through Moradabad. Known for heavy goods vehicle enforcement and overloading checks.',
    violations: ['Speed', 'Overloading', 'Documents'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mbd-002', name: 'Chowk Tiraha - Police Checkpoint', lat: 28.8400, lng: 78.7800,
    category: 'police_checkpoint', district: 'moradabad', severity: 'medium',
    description: 'Traffic police enforcement at Chowk Tiraha. Regular checking drives for helmet and documents.',
    violations: ['Helmet', 'Documents', 'Modified Vehicle'],
    activeHours: 'Daytime', source: 'Moradabad Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // SAHARANPUR
  // ============================================================
  {
    id: 'shp-001', name: 'Court Road - Police Checkpoint', lat: 29.9680, lng: 77.5460,
    category: 'police_checkpoint', district: 'saharanpur', severity: 'high',
    description: 'Traffic police checkpoint near District Court. Major enforcement point. SP-ordered drives.',
    violations: ['Helmet', 'Documents', 'Tinted Glass', 'Modified Vehicle'],
    activeHours: '9AM-7PM', source: 'Saharanpur Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // MATHURA - Holy City
  // ============================================================
  {
    id: 'mth-001', name: 'NH-19 Mathura - Speed Camera', lat: 27.4924, lng: 77.6737,
    category: 'speed_camera', district: 'mathura', severity: 'high',
    description: 'Speed cameras on NH-19 (Delhi-Agra highway) through Mathura section. NHAI enforcement. Speed limit strictly enforced.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'mth-002', name: 'Vrindavan Road - Police Checkpoint', lat: 27.4950, lng: 77.6900,
    category: 'police_checkpoint', district: 'mathura', severity: 'medium',
    description: 'Traffic enforcement on road to Vrindavan. Special checking during festivals. Document and parking violation enforcement.',
    violations: ['Helmet', 'Documents', 'Parking', 'No Entry'],
    activeHours: 'Daytime & festivals', source: 'Mathura Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // JHANSI - Bundelkhand
  // ============================================================
  {
    id: 'jhs-001', name: 'Sipri Bazaar - Police Checkpoint', lat: 25.4484, lng: 78.5685,
    category: 'police_checkpoint', district: 'jhansi', severity: 'medium',
    description: 'Traffic police enforcement near Sipri Bazaar area. Regular helmet and document checking.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: 'Daytime', source: 'Jhansi Police', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'jhs-002', name: 'Jhansi-Kanpur Highway - Speed Camera', lat: 25.4600, lng: 78.6000,
    category: 'speed_camera', district: 'jhansi', severity: 'high',
    description: 'Speed enforcement on Jhansi-Kanpur highway. NHAI speed cameras. Known for commercial vehicle enforcement.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // MUZAFFARNAGAR
  // ============================================================
  {
    id: 'mzn-001', name: 'NH-58 Muzaffarnagar - Speed Camera', lat: 29.4727, lng: 77.7085,
    category: 'speed_camera', district: 'muzaffarnagar', severity: 'high',
    description: 'Speed cameras on NH-58 (Delhi-Dehradun highway) through Muzaffarnagar. NHAI enforcement. Heavy truck corridor.',
    violations: ['Speed', 'Overloading', 'No FASTag'],
    activeHours: '24/7', source: 'NHAI', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // SULTANPUR
  // ============================================================
  {
    id: 'slp-001', name: 'Sultanpur City - Police Checkpoint', lat: 26.2648, lng: 82.0727,
    category: 'police_checkpoint', district: 'sultanpur', severity: 'medium',
    description: 'Traffic police enforcement in Sultanpur city. Regular helmet and document checking. Part of Varanasi Zone enforcement drives.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: 'Daytime', source: 'Sultanpur Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // AZAMGARH
  // ============================================================
  {
    id: 'azm-001', name: 'Azamgarh City - Police Checkpoint', lat: 26.0735, lng: 83.1854,
    category: 'police_checkpoint', district: 'azamgarh', severity: 'medium',
    description: 'Traffic police enforcement at key Azamgarh city crossings. Part of Varanasi Zone coordinated checking drives.',
    violations: ['Helmet', 'Documents', 'Triple Riding', 'Speed'],
    activeHours: 'Daytime', source: 'Azamgarh Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // BALLIA
  // ============================================================
  {
    id: 'bla-001', name: 'NH-19 Ballia - Speed Enforcement', lat: 25.7603, lng: 84.1489,
    category: 'speed_camera', district: 'ballia', severity: 'medium',
    description: 'Speed enforcement on NH-19 near Ballia. Highway patrol and speed gun enforcement.',
    violations: ['Speed', 'Overloading', 'Documents'],
    activeHours: 'Random', source: 'Highway Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // DEORIA
  // ============================================================
  {
    id: 'deo-001', name: 'Deoria City - Police Checkpoint', lat: 26.5024, lng: 83.7791,
    category: 'police_checkpoint', district: 'deoria', severity: 'medium',
    description: 'Traffic enforcement checkpoint in Deoria. Regular drives during festive seasons and Varanasi Zone coordination.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: 'Daytime', source: 'Deoria Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // PRATAPGARH
  // ============================================================
  {
    id: 'ptg-001', name: 'Pratapgarh City - Police Checkpoint', lat: 25.8972, lng: 81.9403,
    category: 'police_checkpoint', district: 'pratapgarh', severity: 'medium',
    description: 'Traffic enforcement at main road junctions. Part of Prayagraj Zone enforcement campaigns.',
    violations: ['Helmet', 'Documents', 'Triple Riding'],
    activeHours: 'Daytime', source: 'Pratapgarh Police', verified: true, lastUpdated: '2026-12'
  },

  // ============================================================
  // MAJOR EXPRESSWAY CAMERAS (Statewide)
  // ============================================================
  {
    id: 'exp-001', name: 'Purvanchal Expressway - Speed Camera (Lucknow End)', lat: 26.8200, lng: 81.1000,
    category: 'speed_camera', district: 'lucknow', severity: 'high',
    description: '341km Purvanchal Expressway speed camera network. Average speed detection system between toll plazas. Speed limit 120 km/h (cars). Rs 2000-4000 fine.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag', 'Wrong Side'],
    activeHours: '24/7', source: 'UPEIDA / Purvanchal Expressway', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'exp-002', name: 'Purvanchal Expressway - Speed Camera (Azamgarh Section)', lat: 26.1000, lng: 83.0000,
    category: 'speed_camera', district: 'azamgarh', severity: 'high',
    description: 'Speed cameras on Purvanchal Expressway Azamgarh section. Average speed detection. Known for heavy fines.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'UPEIDA', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'exp-003', name: 'Purvanchal Expressway - Speed Camera (Ghazipur End)', lat: 25.5900, lng: 83.5500,
    category: 'speed_camera', district: 'ghazipur', severity: 'high',
    description: 'Speed cameras at Purvanchal Expressway Ghazipur terminus. Speed enforcement before exit. FASTag monitoring.',
    violations: ['Speed', 'No FASTag', 'Lane Discipline'],
    activeHours: '24/7', source: 'UPEIDA', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'exp-004', name: 'Bundelkhand Expressway - Speed Camera', lat: 26.0000, lng: 79.5000,
    category: 'speed_camera', district: 'etawah', severity: 'high',
    description: '296km Bundelkhand Expressway speed camera network. Connects Chitrakoot to Agra-Lucknow Expressway. Speed limit 120 km/h.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'UPEIDA', verified: true, lastUpdated: '2026-12'
  },
  {
    id: 'exp-005', name: 'Gorakhpur Link Expressway - Speed Camera', lat: 26.5000, lng: 83.0000,
    category: 'speed_camera', district: 'gorakhpur', severity: 'high',
    description: '91km Gorakhpur Link Expressway connecting Gorakhpur to Purvanchal Expressway. Speed cameras along the route.',
    violations: ['Speed', 'Lane Discipline', 'No FASTag'],
    activeHours: '24/7', source: 'UPEIDA', verified: true, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-25) =====
  {
    id: 'gzb-005', name: 'ITMS Camera - Ghaziabad', lat: 28.6712, lng: 77.4120,
    category: 'itms_camera', district: 'ghaziabad', severity: 'high',
    description: 'AI-discovered ITMS camera in Ghaziabad area. Monitors helmet, documents and parking violations.',
    violations: ['Helmet', 'Documents', 'Parking'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  {
    id: 'mzp-016', name: 'Challan Spot - Mirzapur', lat: 25.1016, lng: 82.6258,
    category: 'community_reported', district: 'mirzapur', severity: 'low',
    description: 'AI-discovered traffic checking point near Mirzapur, Uttar Pradesh.',
    violations: ['Traffic Violation'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // Aurangabad, Jabalpur spots removed: districts not in DISTRICTS list,

  // ===== AI Agent auto-discovered (2026-12-25 13:12) =====
  {
    id: 'ndl-001', name: 'Dehradun - New Delhi', lat: 28.6442, lng: 77.2690,
    category: 'anpr_camera', district: 'new_delhi', severity: 'high',
    description: 'Delhi-Dehradun Expressway ANPR cameras linked to e-challans; 1,000+ fined for speeding in 2 days | Latest News Delhi Hindustan Times',
    violations: ['Speed', 'Documents'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-27 05:36) =====
  {
    id: 'pun-001', name: 'Pune Challan Spot', lat: 18.5214, lng: 73.8545,
    category: 'community_reported', district: 'pune', severity: 'high',
    description: '17 Lakh Challans, Just 9% Recovery: Faulty E-challan Blitz on Mumbai-Pune Expressway Raises Alarm Moneylife',
    violations: ['Traffic Violation'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-27 18:52) =====
  {
    id: 'bla-002', name: 'Ballia Challan Spot', lat: 25.7557, lng: 84.1503,
    category: 'red_light_camera', district: 'ballia', severity: 'high',
    description: 'Checke-challanstatus inBalliaonline. View pending trafficchallans, pay fines easily, and stay compliant with traffic rules.',
    violations: ['Helmet', 'Speed', 'Red Light', 'Documents', 'Drunk Driving', 'Parking', 'Seatbelt'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-28 06:12) =====
  {
    id: 'mum-001', name: 'Yamuna - Mumbai', lat: 19.0388, lng: 72.9098,
    category: 'speed_camera', district: 'mumbai', severity: 'high',
    description: 'Yamuna Expressway: Speed camera logs challan location as 0°N, 0°E; man fined ₹2,000 for driving 1 kmph above limit Livemint',
    violations: ['Speed'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-28 16:32) =====
  {
    id: 'ddn-001', name: 'Dehradun Challan Spot', lat: 30.3256, lng: 78.0437,
    category: 'anpr_camera', district: 'dehradun', severity: 'high',
    description: 'Delhi-Dehradun Expressway ANPR cameras linked to e-challans; 1,000+ fined for speeding in 2 days | Latest News Delhi Hindustan Times',
    violations: ['Speed', 'Documents'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-29 09:28) =====
  {
    id: 'che-001', name: 'Yamuna - Chennai', lat: 12.9903, lng: 80.2661,
    category: 'speed_camera', district: 'chennai', severity: 'high',
    description: 'Yamuna Expressway: Speed camera logs challan location as 0°N, 0°E; man fined ₹2,000 for driving 1 kmph above limit Livemint',
    violations: ['Speed'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  },

  // ===== AI Agent auto-discovered (2026-12-29 23:30) =====
  {
    id: 'hpr-001', name: 'Ghaziabad - Hapur', lat: 28.6981, lng: 77.6077,
    category: 'itms_camera', district: 'hapur', severity: 'high',
    description: 'ITMS trials begin in Ghaziabad, scooter rider without helmet gets first challan The Times of India',
    violations: ['Helmet', 'Documents', 'Parking'],
    activeHours: 'Unknown', source: 'AI Agent Dec 2026', verified: false, lastUpdated: '2026-12'
  }
];
