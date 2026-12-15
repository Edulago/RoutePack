import { DEFAULT_SETTINGS } from '../domain/summary';
import type { Plan, Settings } from '../domain/types';
import type { Operation } from '../services/contracts';

/** With `previousPlan`, the toast offers "Undo". */
type ToastMessage = { text: string; previousPlan?: Plan };

export type State = {
  date: string;
  operation: Operation | null;
  plan: Plan;
  savedPlan: Plan;
  settings: Settings;
  selectedOrderId: string | null;
  focusedRouteId: string | null;
  openRouteIds: string[];
  toast: ToastMessage | null;
};

export type Action =
  | { type: 'dateChanged'; date: string }
  | { type: 'operationLoaded'; operation: Operation }
  /** `basedOn` is the plan used to build the new one. With `message`, the toast offers "Undo". */
  | { type: 'planChanged'; basedOn: Plan; plan: Plan; message?: string }
  | { type: 'planSaved'; plan: Plan }
  | { type: 'toastChanged'; toast: ToastMessage | null }
  | { type: 'orderSelected'; orderId: string | null; routeId: string | null }
  | { type: 'routeOpened'; routeId: string }
  | { type: 'routeToggled'; routeId: string }
  | { type: 'routeFocused'; routeId: string | null }
  | { type: 'settingsChanged'; settings: Partial<Settings> };

export const createState = (date: string): State => ({
  date,
  operation: null,
  plan: {},
  savedPlan: {},
  settings: DEFAULT_SETTINGS,
  selectedOrderId: null,
  focusedRouteId: null,
  openRouteIds: [],
  toast: null,
});

const openRoute = (state: State, routeId: string): State => ({
  ...state,
  focusedRouteId: routeId,
  openRouteIds: [...new Set([...state.openRouteIds, routeId])],
});

const closeRoute = (state: State, routeId: string): State => ({
  ...state,
  focusedRouteId: state.focusedRouteId === routeId ? null : state.focusedRouteId,
  openRouteIds: state.openRouteIds.filter((id) => id !== routeId),
});

function changePlan(state: State, { basedOn, plan, message }: Extract<Action, { type: 'planChanged' }>): State {
  // The plan changed while this result was being calculated: applying it would erase the newer change.
  if (state.plan !== basedOn) return state;
  // Without a message the old toast must go, or its "Undo" would also revert this change.
  return { ...state, plan, toast: message ? { text: message, previousPlan: basedOn } : null };
}

const clearSelection = (state: State): State => ({ ...state, selectedOrderId: null });

export function operationReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'dateChanged':
      return { ...createState(action.date), settings: state.settings };
    case 'operationLoaded': {
      const { operation } = action;
      return { ...state, operation, plan: operation.plan, savedPlan: operation.plan };
    }
    case 'planChanged':
      return changePlan(state, action);
    case 'planSaved':
      return { ...state, savedPlan: action.plan };
    case 'toastChanged':
      return { ...state, toast: action.toast };
    case 'orderSelected': {
      const selected = { ...state, selectedOrderId: action.orderId };
      return action.routeId ? openRoute(selected, action.routeId) : selected;
    }
    case 'routeOpened':
      return openRoute(clearSelection(state), action.routeId);
    case 'routeToggled': {
      const toggle = state.openRouteIds.includes(action.routeId) ? closeRoute : openRoute;
      return toggle(clearSelection(state), action.routeId);
    }
    case 'routeFocused':
      return { ...state, focusedRouteId: action.routeId };
    case 'settingsChanged':
      return { ...state, settings: { ...state.settings, ...action.settings } };
  }
}
