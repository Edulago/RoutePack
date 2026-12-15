import { useEffect, useEffectEvent } from 'react';
import type { Order, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { project } from '../streetMap/projection';
import { LineLegend, RouteLegend, ScaleBar, ZoomControls } from './MapControls';
import { MapLabels } from './MapLabels';
import { DepotMarker, OrderMarker } from './Marker';
import { OrderPopup } from './OrderPopup';
import { RouteLine, type Emphasis } from './RouteLine';
import { StreetLayer } from './StreetLayer';
import { useViewport } from './useViewport';
import { toScreen } from './viewport';

const NO_ORDERS: Order[] = [];

function getEmphasis(routeId: string, focusedRouteId?: string): Emphasis {
  if (!focusedRouteId) return 'normal';
  return routeId === focusedRouteId ? 'focused' : 'dimmed';
}

type Props = {
  summaries: RouteSummary[];
  unassignedOrders?: Order[];
  /** When this changes, the map frames the routes again. */
  fitKey: string;
};

export function RouteMap({ summaries, unassignedOrders = NO_ORDERS, fitKey }: Props) {
  const { depot, savedSummaries, changedRouteIds, focusedRouteId, selectedOrderId, selectOrder } = useOperation();

  const routedOrders = summaries.flatMap(({ orders }) => orders);
  const places = depot ? [depot, ...routedOrders] : routedOrders;
  const map = useViewport(places.map(project), fitKey, () => selectOrder(null));
  const { viewport, size } = map;

  // The focused route may be hidden by the region filter. In that case no route is dimmed.
  const focusedSummary = summaries.find(({ route }) => route.id === focusedRouteId);
  const focusedId = focusedSummary?.route.id;
  const savedSummary = savedSummaries.find(({ route }) => route.id === focusedId && changedRouteIds.includes(route.id));
  const otherSummaries = summaries.filter((summary) => summary !== focusedSummary);

  const selectedOrder = [...routedOrders, ...unassignedOrders].find(({ id }) => id === selectedOrderId);
  const selectedSummary = summaries.find(({ orders }) => orders.some(({ id }) => id === selectedOrderId));

  const revealSelected = useEffectEvent(() => {
    if (selectedOrder) map.reveal(project(selectedOrder));
  });
  useEffect(() => revealSelected(), [selectedOrderId]);

  return (
    <section className="map" aria-label="Mapa das rotas" {...map.containerProps}>
      <div className="map__content" ref={map.layerRef}>
        <StreetLayer viewport={viewport} />
        <MapLabels
          viewport={viewport}
          size={size}
          markers={[...places, ...unassignedOrders].map((place) => toScreen(project(place), viewport))}
        />

        {otherSummaries.map((summary) => (
          <RouteLine
            key={summary.route.id}
            summary={summary}
            emphasis={getEmphasis(summary.route.id, focusedId)}
            viewport={viewport}
          />
        ))}
        {focusedSummary && (
          <RouteLine summary={focusedSummary} savedSummary={savedSummary} emphasis="focused" viewport={viewport} />
        )}

        {unassignedOrders.map((order) => (
          <OrderMarker key={order.id} order={order} viewport={viewport} label="Não alocado" className="unassigned" />
        ))}
        {summaries.flatMap(({ route, orders }) =>
          orders.map((order, index) => (
            <OrderMarker
              key={order.id}
              order={order}
              viewport={viewport}
              label={`${route.id}, parada ${index + 1}`}
              className={getEmphasis(route.id, focusedId)}
              number={index + 1}
              color={route.color}
            />
          )),
        )}
        {depot && <DepotMarker depot={depot} viewport={viewport} />}

        {selectedOrder && (
          <OrderPopup order={selectedOrder} summary={selectedSummary} viewport={viewport} size={size} />
        )}
      </div>

      {summaries.length > 1 && <RouteLegend summaries={summaries} focusedRouteId={focusedId} />}
      <ZoomControls zoomIn={map.zoomIn} zoomOut={map.zoomOut} fit={map.fit} />
      <ScaleBar scale={viewport.scale} />
      <LineLegend hasSavedPath={Boolean(savedSummary)} />
    </section>
  );
}
