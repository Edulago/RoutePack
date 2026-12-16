import { EMPTY_PLAN } from '../domain/plan';
import { DEFAULT_SETTINGS } from '../domain/summary';
import type { Plan, Planning, Settings } from '../domain/types';
import type { Catalog } from '../services/contracts';

/** With `previousPlan`, the toast offers "Undo". */
type ToastMessage = { text: string; previousPlan?: Plan };

export type State = {
  catalog: Catalog | null;
  planningId: string | null;
  /** 0 while the planning has no version. */
  versionNumber: number;
  plan: Plan;
  savedPlan: Plan;
  settings: Settings;
  selectedOrderId: string | null;
  focusedRouteId: string | null;
  openRouteIds: string[];
  toast: ToastMessage | null;
};

export type Action =
  | { type: 'catalogLoaded'; catalog: Catalog }
  /** Records that were created or changed. */
  | { type: 'catalogChanged'; change: Partial<Catalog> }
  | { type: 'versionOpened'; planningId: string; versionNumber: number }
  /** Stores the planning and opens its last version. */
  | { type: 'planningChanged'; planning: Planning }
  /** A saved plan became a version. The user stays where they are. */
  | { type: 'planSaved'; planning: Planning; plan: Plan }
  | { type: 'versionApproved'; planning: Planning }
  /** `basedOn` is the plan used to build the new one. With `message`, the toast offers "Undo". */
  | { type: 'planChanged'; basedOn: Plan; plan: Plan; message?: string }
  | { type: 'toastChanged'; toast: ToastMessage | null }
  | { type: 'orderSelected'; orderId: string | null; routeId: string | null }
  | { type: 'routeOpened'; routeId: string }
  | { type: 'routeToggled'; routeId: string }
  | { type: 'routeFocused'; routeId: string | null }
  | { type: 'settingsChanged'; settings: Partial<Settings> };

export const INITIAL_STATE: State = {
  catalog: null,
  planningId: null,
  versionNumber: 0,
  plan: EMPTY_PLAN,
  savedPlan: EMPTY_PLAN,
  settings: DEFAULT_SETTINGS,
  selectedOrderId: null,
  focusedRouteId: null,
  openRouteIds: [],
  toast: null,
};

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

/** Versions start at 1, so version N is at index N - 1. */
function openVersion(state: State, planningId: string, versionNumber: number): State {
  const planning = state.catalog?.plannings.find(({ id }) => id === planningId);
  const plan = planning?.versions[versionNumber - 1]?.plan ?? EMPTY_PLAN;
  return {
    ...INITIAL_STATE,
    catalog: state.catalog,
    settings: state.settings,
    planningId,
    versionNumber,
    plan,
    savedPlan: plan,
  };
}

function storePlanning(state: State, planning: Planning): State {
  if (!state.catalog) return state;
  const { plannings } = state.catalog;
  const isNew = !plannings.some(({ id }) => id === planning.id);
  const stored = isNew
    ? [...plannings, planning]
    : plannings.map((item) => (item.id === planning.id ? planning : item));
  return { ...state, catalog: { ...state.catalog, plannings: stored } };
}

const clearSelection = (state: State): State => ({ ...state, selectedOrderId: null });

export function operationReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'catalogLoaded': {
      const planning = action.catalog.plannings.at(-1);
      const loaded = { ...state, catalog: action.catalog };
      return planning ? openVersion(loaded, planning.id, planning.versions.length) : loaded;
    }
    case 'catalogChanged':
      return state.catalog ? { ...state, catalog: { ...state.catalog, ...action.change } } : state;
    case 'versionOpened':
      return openVersion(state, action.planningId, action.versionNumber);
    case 'planningChanged':
      return openVersion(storePlanning(state, action.planning), action.planning.id, action.planning.versions.length);
    case 'planSaved':
      return {
        ...storePlanning(state, action.planning),
        savedPlan: action.plan,
        versionNumber: action.planning.versions.length,
      };
    case 'versionApproved':
      return storePlanning(state, action.planning);
    case 'planChanged':
      return changePlan(state, action);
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
