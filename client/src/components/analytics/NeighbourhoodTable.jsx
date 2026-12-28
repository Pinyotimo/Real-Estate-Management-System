import PropTypes from "prop-types";
import { kes } from "./chartTheme";

/** The neighbourhood figures as a table, for reading exact numbers and for screen readers. */
const NeighbourhoodTable = ({ neighbourhoods }) => {
  if (!neighbourhoods.length) return null;
  return (
    <section className="rounded-2xl border border-border bg-card">
      <header className="px-4 pt-4 sm:px-5 sm:pt-5">
        <h3 className="text-[15px] font-semibold text-foreground">Neighbourhood summary</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Exact figures behind the charts</p>
      </header>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-y border-border text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2.5 font-medium sm:px-5">Area</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Homes</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Occupied</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Vacant</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Occupancy</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Avg rent</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium sm:px-5">Rent collected</th>
            </tr>
          </thead>
          <tbody>
            {neighbourhoods.map((n) => (
              <tr key={n.area} className="border-b border-border last:border-0 hover:bg-muted/40">
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-foreground sm:px-5">{n.area}</th>
                <td className="px-3 py-2.5 text-right tabular-nums">{n.count}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n.occupied}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n.available}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n.occupancyRate === null ? "—" : `${n.occupancyRate}%`}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n.avgRent === null ? "—" : kes(n.avgRent)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums sm:px-5">{kes(n.income)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
NeighbourhoodTable.propTypes = { neighbourhoods: PropTypes.array.isRequired };

export default NeighbourhoodTable;
