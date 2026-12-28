import SectionIcon from "./SectionIcon";

import { Map as MapIcon } from "lucide-react";
const MapLinkFields = ({ formData, onChange, idPrefix = "" }) => (
  <div className="add-property-section add-property-section--navy">
    <div className="add-property-section-heading" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <SectionIcon>
        <MapIcon size={14} aria-hidden="true" />
      </SectionIcon>
      Map Location
    </div>
    <div>
      <label className="dashboard-label" htmlFor={`${idPrefix}mapLocation`}>Google Maps Link</label>
      <input
        id={`${idPrefix}mapLocation`}
        type="url"
        name="mapLocation"
        placeholder="https://maps.app.goo.gl/..."
        onChange={onChange}
        className="dashboard-input"
        value={formData.mapLocation}
      />
    </div>
  </div>
);

export default MapLinkFields;