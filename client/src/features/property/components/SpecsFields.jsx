import SectionIcon from "./SectionIcon";

import { Ruler } from "lucide-react";
const SpecsFields = ({ formData, onChange, idPrefix = "" }) => (
  <div className="add-property-section add-property-section--cyan">
    <div className="add-property-section-heading" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <SectionIcon>
        <Ruler size={14} aria-hidden="true" />
      </SectionIcon>
      Specs
    </div>
    <div className="dashboard-form-grid">
      <div>
        <label className="dashboard-label" htmlFor={`${idPrefix}bedrooms`}>Bedrooms</label>
        <input id={`${idPrefix}bedrooms`} type="number" name="bedrooms" placeholder="3" onChange={onChange} className="dashboard-input" value={formData.bedrooms} min="0" />
      </div>
      <div>
        <label className="dashboard-label" htmlFor={`${idPrefix}bathrooms`}>Bathrooms</label>
        <input id={`${idPrefix}bathrooms`} type="number" name="bathrooms" placeholder="2" onChange={onChange} className="dashboard-input" value={formData.bathrooms} min="0" />
      </div>
      <div>
        <label className="dashboard-label" htmlFor={`${idPrefix}squareMeters`}>Size (m²)</label>
        <input id={`${idPrefix}squareMeters`} type="number" name="squareMeters" placeholder="200" onChange={onChange} className="dashboard-input" value={formData.squareMeters} min="0" />
      </div>
      <div>
        <label className="dashboard-label" htmlFor={`${idPrefix}condition`}>Condition</label>
        <select id={`${idPrefix}condition`} name="condition" onChange={onChange} value={formData.condition} className="dashboard-select">
          <option value="Brand New">Brand New</option>
          <option value="Excellent">Excellent</option>
          <option value="Renovated">Renovated</option>
          <option value="Good">Good</option>
          <option value="Needs Work">Needs Work</option>
        </select>
      </div>
    </div>
  </div>
);

export default SpecsFields;