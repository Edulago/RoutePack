import { indexById } from '../../domain/collections';
import { createItem, getVolume, measureItems } from '../../domain/packages';
import type { Depot, Order, Package, Plan, Planning, Product, Route, Vehicle } from '../../domain/types';

// Fictional data. Times are minutes since midnight.

export const DEPOT: Depot = { name: 'CD Cidade Industrial', address: 'R. João Bettega, 5700', district: 'Cidade Industrial', lon: -49.3395, lat: -25.4935 };

const PACKAGES: Record<string, Omit<Package, 'id'>> = {
  sack10: { name: 'Saco 10 kg', weight: 10, length: 0.55, width: 0.38, height: 0.12 },
  sack15: { name: 'Saco 15 kg', weight: 15, length: 0.65, width: 0.42, height: 0.13 },
  sack25: { name: 'Saco 25 kg', weight: 25, length: 0.8, width: 0.5, height: 0.15 },
  bag500: { name: 'Bag 500 kg', weight: 500, length: 0.95, width: 0.95, height: 0.95 },
  bag1000: { name: 'Bag 1.000 kg', weight: 1000, length: 1, width: 1, height: 1.5 },
};

const createProduct = (id: string, name: string, sku: string, packageIds: string[]): Product => ({
  id,
  name,
  sku,
  packages: packageIds.map((packageId) => ({ id: packageId, ...PACKAGES[packageId] })),
});

export const PRODUCTS: Product[] = [
  createProduct('marandu', 'Brachiaria brizantha cv. Marandu', 'BRA-MARANDU', ['sack25', 'bag500', 'bag1000']),
  createProduct('piata', 'Brachiaria brizantha cv. Piatã', 'BRA-PIATA', ['sack25', 'bag1000']),
  createProduct('ruziziensis', 'Brachiaria ruziziensis', 'BRA-RUZIZIENSIS', ['sack25', 'bag500', 'bag1000']),
  createProduct('humidicola', 'Brachiaria humidicola', 'BRA-HUMIDICOLA', ['sack15', 'sack25']),
  createProduct('mavuno', 'Brachiaria híbrida Mavuno', 'BRA-MAVUNO', ['sack10', 'sack15']),
  createProduct('mombaca', 'Panicum maximum cv. Mombaça', 'PAN-MOMBACA', ['sack10', 'sack25']),
];

const productsById = indexById(PRODUCTS);

type OrderData = Omit<Order, 'id' | 'label' | 'items' | 'volume' | 'weight' | 'isCancelled' | 'revision'>;
type ItemData = [productId: string, packageId: string, quantity: number];

function createOrder(data: OrderData, itemsData: ItemData[]): Order {
  const items = itemsData.map(([productId, packageId, quantity], index) => {
    const product = productsById[productId];
    return createItem(`${data.orderNumber}-${index + 1}`, product, indexById(product.packages)[packageId], quantity);
  });
  return { ...data, id: data.orderNumber, label: data.orderNumber, isCancelled: false, revision: 1, items, ...measureItems(items) };
}

export const ORDERS: Order[] = [
  createOrder({ orderNumber: '48201', customer: 'Agropecuária Boa Vista', zipCode: '82900-001', address: 'Av. Paraná, 1820', district: 'Boa Vista', region: 'Norte', lon: -49.2435, lat: -25.386, windowStart: 480, windowEnd: 720, onHold: false }, [['marandu', 'sack25', 12]]),
  createOrder({ orderNumber: '48202', customer: 'Sítio Santa Cândida', zipCode: '82900-002', address: 'R. Fernando de Noronha, 640', district: 'Santa Cândida', region: 'Norte', lon: -49.2265, lat: -25.373, windowStart: 480, windowEnd: 720, onHold: false }, [['mavuno', 'sack10', 10]]),
  createOrder({ orderNumber: '48203', customer: 'Agro Bacacheri', zipCode: '82900-003', address: 'R. Erasto Gaertner, 915', district: 'Bacacheri', region: 'Norte', lon: -49.2235, lat: -25.393, windowStart: 480, windowEnd: 1080, onHold: false }, [['ruziziensis', 'bag500', 1], ['ruziziensis', 'sack25', 2]]),
  createOrder({ orderNumber: '48204', customer: 'Casa da Lavoura Cabral', zipCode: '82900-004', address: 'R. Munhoz da Rocha, 410', district: 'Cabral', region: 'Norte', lon: -49.253, lat: -25.4045, windowStart: 480, windowEnd: 660, onHold: false }, [['mombaca', 'sack25', 11]]),
  createOrder({ orderNumber: '48205', customer: 'Campo & Pasto Ahú', zipCode: '82900-005', address: 'R. Alberto Bolliger, 233', district: 'Ahú', region: 'Norte', lon: -49.2615, lat: -25.4035, windowStart: 540, windowEnd: 1020, onHold: false }, [['piata', 'sack25', 15]]),
  createOrder({ orderNumber: '48206', customer: 'Sementes Pilarzinho', zipCode: '82900-006', address: 'R. Mateus Leme, 4120', district: 'Pilarzinho', region: 'Norte', lon: -49.2745, lat: -25.3925, windowStart: 480, windowEnd: 1020, onHold: false }, [['marandu', 'bag500', 1], ['piata', 'sack25', 4]]),
  createOrder({ orderNumber: '48207', customer: 'Rural Horizonte', zipCode: '82900-007', address: 'R. Nilo Peçanha, 1505', district: 'Pilarzinho', region: 'Norte', lon: -49.2835, lat: -25.3985, windowStart: 540, windowEnd: 1080, onHold: false }, [['humidicola', 'sack25', 10]]),
  createOrder({ orderNumber: '48208', customer: 'Colégio Agrícola Aurora', zipCode: '82900-008', address: 'R. Belém, 388', district: 'Cabral', region: 'Norte', lon: -49.2495, lat: -25.4105, windowStart: 780, windowEnd: 1020, onHold: false }, [['humidicola', 'sack25', 8]]),
  createOrder({ orderNumber: '48231', customer: 'Empório Rural Felicidade', zipCode: '82900-009', address: 'Av. Manoel Ribas, 5875', district: 'Santa Felicidade', region: 'Oeste', lon: -49.3315, lat: -25.3985, windowStart: 480, windowEnd: 840, onHold: false }, [['marandu', 'bag500', 1], ['marandu', 'sack25', 5]]),
  createOrder({ orderNumber: '48232', customer: 'Haras Campo Comprido', zipCode: '82900-010', address: 'R. Eduardo Sprada, 3920', district: 'Campo Comprido', region: 'Oeste', lon: -49.3475, lat: -25.4475, windowStart: 480, windowEnd: 1080, onHold: false }, [['ruziziensis', 'bag500', 1]]),
  createOrder({ orderNumber: '48233', customer: 'Agro Fazendinha', zipCode: '82900-011', address: 'R. Carlos Klemtz, 1330', district: 'Fazendinha', region: 'Oeste', lon: -49.3225, lat: -25.4765, windowStart: 480, windowEnd: 720, onHold: false }, [['mombaca', 'sack25', 18]]),
  createOrder({ orderNumber: '48234', customer: 'Chácara São Braz', zipCode: '82900-012', address: 'R. Antônio Escorsin, 1508', district: 'São Braz', region: 'Oeste', lon: -49.3515, lat: -25.4195, windowStart: 600, windowEnd: 1080, onHold: false }, [['mavuno', 'sack15', 20], ['mavuno', 'sack10', 10]]),
  createOrder({ orderNumber: '48235', customer: 'Pastagens Ecoville', zipCode: '82900-013', address: 'R. Prof. Pedro Viriato P. de Souza, 2640', district: 'Mossunguê', region: 'Oeste', lon: -49.3245, lat: -25.4395, windowStart: 540, windowEnd: 1080, onHold: false }, [['piata', 'sack25', 19]]),
  createOrder({ orderNumber: '48236', customer: 'Armazém Rural Portão', zipCode: '82900-014', address: 'R. João Bettega, 880', district: 'Portão', region: 'Oeste', lon: -49.3075, lat: -25.4815, windowStart: 480, windowEnd: 1080, onHold: false }, [['humidicola', 'sack25', 9]]),
  createOrder({ orderNumber: '48237', customer: 'Viveiro Orleans', zipCode: '82900-015', address: 'R. João Falarz, 460', district: 'Orleans', region: 'Oeste', lon: -49.3615, lat: -25.4255, windowStart: 480, windowEnd: 1020, onHold: false }, [['mombaca', 'sack10', 15]]),
  createOrder({ orderNumber: '48251', customer: 'Mercado Agrícola Mercês', zipCode: '82900-016', address: 'Av. Manoel Ribas, 1015', district: 'Mercês', region: 'Centro', lon: -49.2905, lat: -25.4185, windowStart: 480, windowEnd: 1080, onHold: false }, [['marandu', 'sack25', 12]]),
  createOrder({ orderNumber: '48252', customer: 'Jardinagem Seminário', zipCode: '82900-017', address: 'Av. Sete de Setembro, 6420', district: 'Seminário', region: 'Centro', lon: -49.3005, lat: -25.4515, windowStart: 540, windowEnd: 1080, onHold: false }, [['mavuno', 'sack10', 11]]),
  createOrder({ orderNumber: '48255', customer: 'Cooperativa Barigui', zipCode: '82900-018', address: 'R. Mário Tourinho, 1805', district: 'Campina do Siqueira', region: 'Oeste', lon: -49.3085, lat: -25.4445, windowStart: 480, windowEnd: 1080, onHold: true }, [['ruziziensis', 'bag500', 1], ['ruziziensis', 'sack25', 2]]),
  // Heavier than any vehicle of the planning: it only travels in parts.
  createOrder({ orderNumber: '48260', customer: 'Fazenda Campina', zipCode: '82900-019', address: 'R. João Gualberto, 2200', district: 'Juvevê', region: 'Norte', lon: -49.2605, lat: -25.4135, windowStart: 480, windowEnd: 1080, onHold: false }, [['marandu', 'bag1000', 4], ['piata', 'sack25', 20]]),
];

const createVehicle = (data: Omit<Vehicle, 'volumeCapacity'>): Vehicle => ({ ...data, volumeCapacity: getVolume(data) });

export const VEHICLES: Vehicle[] = [
  createVehicle({ id: 'V02', code: 'VC-02', type: 'VUC baú', plate: 'RHB-7D05', driver: 'Luciana Prestes', length: 4.5, width: 2, height: 2, weightCapacity: 3000, costPerKm: 3.2, inMaintenance: false }),
  createVehicle({ id: 'V03', code: 'VC-03', type: 'VUC baú', plate: 'SDT-1F88', driver: 'Edson Kaminski', length: 4.5, width: 2, height: 2, weightCapacity: 3000, costPerKm: 3.2, inMaintenance: false }),
  createVehicle({ id: 'V06', code: 'FC-06', type: 'Furgão compacto', plate: 'SFU-5B10', driver: 'Rafael Dittrich', length: 2, width: 1.5, height: 1.1, weightCapacity: 650, costPerKm: 2.1, inMaintenance: false }),
  createVehicle({ id: 'V07', code: 'VC-07', type: 'VUC baú longo', plate: 'TAM-8E42', driver: 'Marli Stocco', length: 5, width: 2, height: 2, weightCapacity: 3400, costPerKm: 3.6, inMaintenance: false }),
  createVehicle({ id: 'V08', code: 'TR-08', type: 'Truck baú', plate: 'BCQ-3H19', driver: 'Jonas Wendler', length: 8, width: 2.4, height: 2.5, weightCapacity: 12000, costPerKm: 5.4, inMaintenance: true }),
];

export const ROUTE_COLORS = ['#2563EB', '#7C3AED', '#0F766E', '#B45309', '#BE185D'];

export const ROUTES: Route[] = [
  { id: 'R-101', region: 'Norte', color: ROUTE_COLORS[0], driver: VEHICLES[0].driver },
  { id: 'R-102', region: 'Oeste', color: ROUTE_COLORS[1], driver: VEHICLES[1].driver },
];

export const INITIAL_PLAN: Plan = {
  routes: {
    'R-101': { vehicleId: 'V02', orderIds: ['48206', '48207', '48205', '48204', '48202', '48201', '48203', '48208'] },
    'R-102': { vehicleId: 'V03', orderIds: ['48233', '48236', '48235', '48231', '48234', '48237', '48232'] },
  },
  parts: {},
};

const PLANNING_ORDERS = ORDERS.filter(({ onHold }) => !onHold);
const PLANNING_VEHICLES = VEHICLES.filter(({ inMaintenance }) => !inMaintenance);

export const PLANNINGS: Planning[] = [
  {
    id: 'P1',
    name: 'Entregas Curitiba',
    date: '2026-12-15',
    orderNumbers: PLANNING_ORDERS.map(({ orderNumber }) => orderNumber),
    vehicleIds: PLANNING_VEHICLES.map(({ id }) => id),
    versions: [
      {
        number: 1,
        source: 'optimization',
        isApproved: false,
        routes: ROUTES,
        plan: INITIAL_PLAN,
        snapshot: { depot: DEPOT, orders: PLANNING_ORDERS, vehicles: PLANNING_VEHICLES },
      },
    ],
  },
];
