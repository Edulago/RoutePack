import type { OperationService, RoutingService } from './contracts';
import { operationMock } from './mock/operationMock';
import { routingMock } from './mock/routingMock';

// The only place that picks an implementation. To use an API, change it here.
export const operationService: OperationService = operationMock;
export const routingService: RoutingService = routingMock;
export { OPERATION_DATE as INITIAL_DATE } from './mock/data';
