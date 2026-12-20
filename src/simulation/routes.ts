import type { SimulatedRouteDefinition } from './types'

/**
 * Curated road-corridor waypoint sequences along real Indian national highways.
 * Strictly for SIMULATED demonstration tracking — zero paid routing API dependency.
 */
export const DEMO_ROUTES: Record<string, SimulatedRouteDefinition> = {
  pune_bengaluru: {
    id: 'rt-pune-blr',
    name: 'Pune → Bengaluru',
    highway: 'NH-48',
    originName: 'Pune, MH',
    destinationName: 'Bengaluru, KA',
    waypoints: [
      [18.5204, 73.8567], // Pune
      [18.2345, 73.9240], // Shirwal
      [17.6805, 74.0183], // Satara
      [17.2856, 74.1815], // Karad
      [16.7050, 74.2433], // Kolhapur
      [16.2121, 74.3820], // Nipani
      [15.8497, 74.4977], // Belagavi
      [15.4589, 75.0078], // Dharwad
      [15.3647, 75.1240], // Hubballi
      [14.7950, 75.3990], // Haveri
      [14.4644, 75.9218], // Davangere
      [14.2251, 76.3980], // Chitradurga
      [13.7495, 76.9001], // Sira
      [13.3379, 77.1173], // Tumakuru
      [13.0890, 77.4500], // Nelamangala
      [12.9716, 77.5946], // Bengaluru
    ],
  },
  pune_hyderabad: {
    id: 'rt-pune-hyd',
    name: 'Pune → Hyderabad',
    highway: 'NH-65',
    originName: 'Pune, MH',
    destinationName: 'Hyderabad, TS',
    waypoints: [
      [18.5204, 73.8567], // Pune
      [18.4200, 74.2500], // Yavat
      [18.2929, 74.6780], // Bhigwan
      [18.1700, 75.0200], // Indapur
      [18.0200, 75.3500], // Tembhurni
      [17.8500, 75.6500], // Mohol
      [17.6599, 75.9064], // Solapur
      [17.8400, 76.6200], // Umarga
      [17.7810, 77.1190], // Humnabad
      [17.6800, 77.6100], // Zaheerabad
      [17.5700, 77.9600], // Sangareddy
      [17.4850, 78.2600], // Patancheru
      [17.3850, 78.4867], // Hyderabad
    ],
  },
  mumbai_ahmedabad: {
    id: 'rt-bom-amd',
    name: 'Mumbai → Ahmedabad',
    highway: 'NH-48',
    originName: 'Mumbai, MH',
    destinationName: 'Ahmedabad, GJ',
    waypoints: [
      [19.0760, 72.8777], // Mumbai
      [19.2403, 72.9700], // Thane / Ghodbunder
      [19.4500, 72.8500], // Vasai
      [19.8600, 72.9200], // Manor
      [20.1500, 72.9100], // Talasari
      [20.3893, 72.9106], // Vapi
      [20.5992, 72.9342], // Valsad
      [20.9467, 72.9520], // Navsari
      [21.1702, 72.8311], // Surat
      [21.5200, 72.9800], // Ankleshwar
      [21.7051, 72.9959], // Bharuch
      [22.3072, 73.1812], // Vadodara
      [22.5645, 72.9289], // Anand
      [22.6916, 72.8634], // Nadiad
      [23.0225, 72.5714], // Ahmedabad
    ],
  },
  chennai_coimbatore: {
    id: 'rt-maa-cjb',
    name: 'Chennai → Coimbatore',
    highway: 'NH-48 / NH-544',
    originName: 'Chennai, TN',
    destinationName: 'Coimbatore, TN',
    waypoints: [
      [13.0827, 80.2707], // Chennai
      [12.9700, 79.9600], // Sriperumbudur
      [12.8342, 79.7036], // Kanchipuram
      [12.9165, 79.1325], // Vellore
      [12.6900, 78.6200], // Ambur / Vaniyambadi
      [12.5186, 78.2137], // Krishnagiri
      [12.1211, 78.1582], // Dharmapuri
      [11.6643, 78.1460], // Salem
      [11.3410, 77.7172], // Erode
      [11.1085, 77.3411], // Tiruppur
      [11.0168, 76.9558], // Coimbatore
    ],
  },
  mumbai_goa: {
    id: 'rt-bom-goa',
    name: 'Mumbai → Goa',
    highway: 'NH-66',
    originName: 'Mumbai, MH',
    destinationName: 'Panaji, GA',
    waypoints: [
      [19.0760, 72.8777], // Mumbai
      [18.9894, 73.1175], // Panvel
      [18.7380, 73.0950], // Pen
      [18.4400, 73.2300], // Nagothane
      [18.2340, 73.3290], // Mangaon
      [18.0810, 73.4180], // Mahad
      [17.5323, 73.5178], // Chiplun
      [17.1670, 73.5510], // Sangameshwar
      [16.9902, 73.3120], // Ratnagiri bypass
      [16.6520, 73.5930], // Rajapur
      [16.2650, 73.7110], // Kankavli
      [15.9060, 73.8160], // Sawantwadi
      [15.5950, 73.8120], // Mapusa
      [15.4909, 73.8278], // Panaji
    ],
  },
  ahmedabad_indore: {
    id: 'rt-amd-idr',
    name: 'Ahmedabad → Indore',
    highway: 'NH-47',
    originName: 'Ahmedabad, GJ',
    destinationName: 'Indore, MP',
    waypoints: [
      [23.0225, 72.5714], // Ahmedabad
      [22.9000, 72.9200], // Kathlal
      [22.7788, 73.6143], // Godhra
      [22.8380, 74.2590], // Dahod
      [22.7550, 74.6020], // Jhabua
      [22.6460, 74.9800], // Rajgarh
      [22.6013, 75.3025], // Dhar
      [22.6300, 75.6000], // Betma
      [22.7196, 75.8577], // Indore
    ],
  },
  pune_nagpur: {
    id: 'rt-pune-nag',
    name: 'Pune → Nagpur',
    highway: 'NH-60 / Samruddhi',
    originName: 'Pune, MH',
    destinationName: 'Nagpur, MH',
    waypoints: [
      [18.5204, 73.8567], // Pune
      [19.0948, 74.7480], // Ahilyanagar
      [19.5560, 75.0400], // Newasa
      [19.8762, 75.3433], // Chh. Sambhajinagar
      [19.8347, 75.8816], // Jalna
      [20.2300, 76.4800], // Mehkar
      [20.4800, 76.9800], // Karanja Lad
      [20.7500, 77.5200], // Pulgaon
      [20.9320, 77.7523], // Amravati
      [20.7453, 78.6022], // Wardha
      [21.1458, 79.0882], // Nagpur
    ],
  },
  surat_mumbai: {
    id: 'rt-stv-bom',
    name: 'Surat → Mumbai',
    highway: 'NH-48',
    originName: 'Surat, GJ',
    destinationName: 'Mumbai, MH',
    waypoints: [
      [21.1702, 72.8311], // Surat
      [20.9467, 72.9520], // Navsari
      [20.5992, 72.9342], // Valsad
      [20.3893, 72.9106], // Vapi
      [20.1500, 72.9100], // Talasari
      [19.8600, 72.9200], // Manor
      [19.4500, 72.8500], // Vasai
      [19.2403, 72.9700], // Thane
      [19.0760, 72.8777], // Mumbai
    ],
  },
  nashik_pune: {
    id: 'rt-nsk-pune',
    name: 'Nashik → Pune',
    highway: 'NH-60',
    originName: 'Nashik, MH',
    destinationName: 'Pune, MH',
    waypoints: [
      [19.9975, 73.7898], // Nashik
      [19.8450, 74.0000], // Sinnar
      [19.5771, 74.2080], // Sangamner
      [19.2200, 74.0600], // Narayangaon
      [18.8800, 73.8800], // Rajgurunagar
      [18.7606, 73.8636], // Chakan
      [18.5204, 73.8567], // Pune
    ],
  },
  jaipur_delhi: {
    id: 'rt-jai-del',
    name: 'Jaipur → Delhi',
    highway: 'NH-48',
    originName: 'Jaipur, RJ',
    destinationName: 'New Delhi, DL',
    waypoints: [
      [26.9124, 75.7873], // Jaipur
      [27.2500, 75.9600], // Shahpura
      [27.7050, 76.1990], // Kotputli
      [27.8880, 76.2800], // Behror
      [28.0970, 76.6200], // Neemrana / Rewari
      [28.2080, 76.7940], // Dharuhera
      [28.3670, 76.9420], // Manesar
      [28.4595, 77.0266], // Gurugram
      [28.6139, 77.2090], // New Delhi
    ],
  },
}
