# Routeback

Back office for load and route planning. Front end only, with mock data: there is no server and nothing leaves the browser.

## Run

```bash
npm install
npm run dev     # opens http://localhost:5173/overview in the browser
npm test        # unit tests
npm run lint    # finds unsafe code, such as effects with missing dependencies
npm run build   # type check and production build
```

## Structure

| Folder | Responsibility | Knows about |
|---|---|---|
| `domain/` | Business rules as pure functions | Nothing else |
| `streetMap/` | Street network and shortest path | `domain` types |
| `services/` | Where data comes from (mock today) | `domain`, `streetMap` |
| `state/` | Current plan and user actions | `domain`, `services` |
| `components/` | Reusable visual pieces | `domain`, `state` |
| `routePanel/` | Route cards, stops and drag and drop | `components`, `state` |
| `map/` | Map, markers, zoom and pan | `streetMap`, `state` |
| `pages/` | One file per screen | Everything above |

## Main decisions

**Only the plan is stored.** Distance, occupancy, arrival times and alerts are calculated from it (`domain/summary.ts`). Stored copies would eventually disagree with the plan.

**Every change goes through `domain/plan.ts`.** Dragging, the arrow keys, the order table and the route card all use `moveOrder`, so the rule "an order is in one route only" lives in one place.

**The plan changes while dragging, not only on drop.** That is why the map follows the movement. The plan from before the drag is kept for Undo and Escape.

**Services return promises even in the mock.** Replacing them with an API does not change the pages.

## Where to start reading

1. `domain/types.ts`: the vocabulary of the project.
2. `domain/plan.ts` and its test: the core rules.
3. `state/useActions.ts`: everything the user can do.
4. `routePanel/StopDragging.tsx`: how a drag becomes a new plan.

## Connecting an API later

Implement `OperationService` and `RoutingService` (`services/contracts.ts`) and change the two lines in `services/index.ts`. `RoutingService` matches the `route` and `table` services of OSRM.

With a real routing API, add a debounce in `state/useRoutePaths.ts`: dragging would otherwise send one request per position. Late answers are already ignored there.

## Language

Code, comments and URLs are in English. Every text the user sees is in Brazilian Portuguese, written next to the component that shows it. Statuses use English codes (`onHold`) and their labels live in the page.

## Limits

- The street map is a schematic version of Curitiba. Customers, orders, drivers and plates are fictional.
- Saving keeps the plan in memory. Reloading the page restores the initial data.
- Optimization is a heuristic (2-opt with relocation). It does not guarantee the best sequence.
