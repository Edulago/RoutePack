import type { Depot, Order, Plan, Route, Vehicle } from '../../domain/types';

// Fictional data. Times are minutes since midnight.
export const OPERATION_DATE = '2026-12-15';

export const DEPOT: Depot = { name: 'CD Cidade Industrial', lon: -49.3395, lat: -25.4935 };

export const ROUTES: Route[] = [
  { id: 'R-101', region: 'Norte', color: '#2563EB', driver: 'Luciana Prestes' },
  { id: 'R-102', region: 'Oeste', color: '#7C3AED', driver: 'Edson Kaminski' },
];

export const VEHICLES: Vehicle[] = [
  { id: 'V02', code: 'VC-02', type: 'VUC baú', plate: 'RHB-7D05', volumeCapacity: 18, weightCapacity: 3000, inMaintenance: false },
  { id: 'V03', code: 'VC-03', type: 'VUC baú', plate: 'SDT-1F88', volumeCapacity: 18, weightCapacity: 3000, inMaintenance: false },
  { id: 'V06', code: 'FC-06', type: 'Furgão compacto', plate: 'SFU-5B10', volumeCapacity: 3.3, weightCapacity: 650, inMaintenance: false },
  { id: 'V07', code: 'VC-07', type: 'VUC baú longo', plate: 'TAM-8E42', volumeCapacity: 20, weightCapacity: 3400, inMaintenance: false },
  { id: 'V08', code: 'TR-08', type: 'Truck baú', plate: 'BCQ-3H19', volumeCapacity: 48, weightCapacity: 12000, inMaintenance: true },
];

export const INITIAL_PLAN: Plan = {
  'R-101': { vehicleId: 'V02', orderIds: ['48206', '48207', '48205', '48204', '48202', '48201', '48203', '48208'] },
  'R-102': { vehicleId: 'V03', orderIds: ['48233', '48236', '48235', '48231', '48234', '48237', '48232'] },
};

export const ORDERS: Order[] = [
  { id: '48201', customer: 'Mercearia Boa Praça', address: 'Av. Paraná, 1820', district: 'Boa Vista', region: 'Norte', lon: -49.2435, lat: -25.386, volume: 1.9, weight: 310, windowStart: 480, windowEnd: 720, onHold: false },
  { id: '48202', customer: 'Farmácia Vida Plena', address: 'R. Fernando de Noronha, 640', district: 'Santa Cândida', region: 'Norte', lon: -49.2265, lat: -25.373, volume: 0.8, weight: 95, windowStart: 480, windowEnd: 720, onHold: false },
  { id: '48203', customer: 'Autopeças Bacacheri', address: 'R. Erasto Gaertner, 915', district: 'Bacacheri', region: 'Norte', lon: -49.2235, lat: -25.393, volume: 3.1, weight: 540, windowStart: 480, windowEnd: 1080, onHold: false },
  { id: '48204', customer: 'Padaria Trigo Nobre', address: 'R. Munhoz da Rocha, 410', district: 'Cabral', region: 'Norte', lon: -49.253, lat: -25.4045, volume: 1.4, weight: 280, windowStart: 480, windowEnd: 660, onHold: false },
  { id: '48205', customer: 'Pet Center Ahú', address: 'R. Alberto Bolliger, 233', district: 'Ahú', region: 'Norte', lon: -49.2615, lat: -25.4035, volume: 2.2, weight: 365, windowStart: 540, windowEnd: 1020, onHold: false },
  { id: '48206', customer: 'Casa do Construtor Norte', address: 'R. Mateus Leme, 4120', district: 'Pilarzinho', region: 'Norte', lon: -49.2745, lat: -25.3925, volume: 3.4, weight: 610, windowStart: 480, windowEnd: 1020, onHold: false },
  { id: '48207', customer: 'Livraria Horizonte', address: 'R. Nilo Peçanha, 1505', district: 'Pilarzinho', region: 'Norte', lon: -49.2835, lat: -25.3985, volume: 1.1, weight: 240, windowStart: 540, windowEnd: 1080, onHold: false },
  { id: '48208', customer: 'Colégio Santa Aurora', address: 'R. Belém, 388', district: 'Cabral', region: 'Norte', lon: -49.2495, lat: -25.4105, volume: 1.3, weight: 190, windowStart: 780, windowEnd: 1020, onHold: false },
  { id: '48231', customer: 'Empório Santa Felicidade', address: 'Av. Manoel Ribas, 5875', district: 'Santa Felicidade', region: 'Oeste', lon: -49.3315, lat: -25.3985, volume: 3.9, weight: 620, windowStart: 480, windowEnd: 840, onHold: false },
  { id: '48232', customer: 'Campo Comprido Decor', address: 'R. Eduardo Sprada, 3920', district: 'Campo Comprido', region: 'Oeste', lon: -49.3475, lat: -25.4475, volume: 4.6, weight: 510, windowStart: 480, windowEnd: 1080, onHold: false },
  { id: '48233', customer: 'Mini Mercado Fazendinha', address: 'R. Carlos Klemtz, 1330', district: 'Fazendinha', region: 'Oeste', lon: -49.3225, lat: -25.4765, volume: 2.1, weight: 430, windowStart: 480, windowEnd: 720, onHold: false },
  { id: '48234', customer: 'Vinhos São Braz', address: 'R. Antônio Escorsin, 1508', district: 'São Braz', region: 'Oeste', lon: -49.3515, lat: -25.4195, volume: 1.8, weight: 390, windowStart: 600, windowEnd: 1080, onHold: false },
  { id: '48235', customer: 'Academia Ecoville', address: 'R. Prof. Pedro Viriato P. de Souza, 2640', district: 'Mossunguê', region: 'Oeste', lon: -49.3245, lat: -25.4395, volume: 3.2, weight: 480, windowStart: 540, windowEnd: 1080, onHold: false },
  { id: '48236', customer: 'Colchões Portão', address: 'R. João Bettega, 880', district: 'Portão', region: 'Oeste', lon: -49.3075, lat: -25.4815, volume: 2.6, weight: 220, windowStart: 480, windowEnd: 1080, onHold: false },
  { id: '48237', customer: 'Viveiro Orleans', address: 'R. João Falarz, 460', district: 'Orleans', region: 'Oeste', lon: -49.3615, lat: -25.4255, volume: 1.1, weight: 150, windowStart: 480, windowEnd: 1020, onHold: false },
  { id: '48251', customer: 'Mercado Mercês', address: 'Av. Manoel Ribas, 1015', district: 'Mercês', region: 'Centro', lon: -49.2905, lat: -25.4185, volume: 1.7, weight: 295, windowStart: 480, windowEnd: 1080, onHold: false },
  { id: '48252', customer: 'Studio Seminário', address: 'Av. Sete de Setembro, 6420', district: 'Seminário', region: 'Centro', lon: -49.3005, lat: -25.4515, volume: 0.9, weight: 110, windowStart: 540, windowEnd: 1080, onHold: false },
  { id: '48255', customer: 'Eletro Barigui', address: 'R. Mário Tourinho, 1805', district: 'Campina do Siqueira', region: 'Oeste', lon: -49.3085, lat: -25.4445, volume: 4.2, weight: 560, windowStart: 480, windowEnd: 1080, onHold: true },
];
