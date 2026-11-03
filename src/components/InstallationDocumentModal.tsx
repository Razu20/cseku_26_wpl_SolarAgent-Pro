
import { LocaleElement as L } from '../i18n/LocaleProvider';
export interface InstallationDocProps {
  order: any;
  onClose: () => void;
}

export function InstallationDocumentModal({ order, onClose }: { order: any; onClose: () => void }) {
  if (!order) return null;

  const config = order.configuration || {};
  const estimate = order.estimate || {};
  const sizing = estimate.systemSizing || {};
  const pricing = order.pricing || estimate.pricing || {};
  const bom = estimate.billOfMaterials || [];
  const systemDesign = estimate.systemDesign || {};
  const loads = estimate.loads || [];

  function handlePrint() {
    window.print();
  }

  function handleDownloadJson() {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(order, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `SolarAgent_${order.orderNumber}_Installation_Report.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  return (
    <L as="div" className="doc-modal-overlay">
      <L as="div" className="doc-modal-content">
        <L as="div" className="doc-modal-actions no-print">
          <L as="div">
            <L as="strong">Document Preview: {order.orderNumber}</L>
            <L as="span" className="pill success" style={{ marginLeft: '10px' }}>
              {order.status?.toUpperCase()}
            </L>
          </L>
          <L as="div" style={{ display: 'flex', gap: '8px' }}>
            <L as="button" className="primary-button" onClick={handlePrint} type="button">
              🖨️ Print / Save PDF
            </L>
            <L as="button" className="secondary-button" onClick={handleDownloadJson} type="button">
              ⬇️ Export JSON
            </L>
            <L as="button" className="text-button" onClick={onClose} type="button">
              ✕ Close
            </L>
          </L>
        </L>

        <L as="div" className="printable-document">
          {/* Header */}
          <L as="div" className="doc-header">
            <L as="div">
              <L as="h1" style={{ margin: 0, color: '#1a365d', fontSize: '26px' }}>SOLARAGENT PRO BANGLADESH</L>
              <L as="p" style={{ margin: '4px 0', color: '#4a5568', fontSize: '13px' }}>
                Certified Turnkey Renewable Energy Engineering & Field Installation Document
              </L>
              <L as="small" style={{ color: '#718096' }}>
                Corporate: Level 9, Green Energy Tower, Banani, Dhaka-1213 &bull; Helpline: +880 9612-SOLAR &bull; RJSC: REG-BD-2024-9182
              </L>
            </L>
            <L as="div" style={{ textAlign: 'right' }}>
              <L as="div" style={{ fontSize: '18px', fontWeight: 'bold', color: '#2b6cb0' }}>{order.orderNumber}</L>
              <L as="small">Date: {new Date(order.createdAt || Date.now()).toLocaleDateString()}</L>
              <L as="div" style={{ marginTop: '4px' }}>
                <L as="span" className="pill">{order.projectType?.toUpperCase()} SYSTEM</L>
              </L>
            </L>
          </L>

          <L as="hr" style={{ border: 'none', borderTop: '2px solid #2b6cb0', margin: '20px 0' }} />

          {/* Customer & Location Details */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">1. Customer & Site Identification</L>
            <L as="table" className="doc-table">
              <L as="tbody">
                <L as="tr">
                  <L as="td" className="doc-label">Customer Name:</L>
                  <L as="td"><L as="strong">{order.customerName}</L></L>
                  <L as="td" className="doc-label">Contact Phone:</L>
                  <L as="td"><L as="strong">{order.contactNumber}</L></L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Email Address:</L>
                  <L as="td">{order.email || 'N/A'}</L>
                  <L as="td" className="doc-label">Installation Address:</L>
                  <L as="td">{order.address || `${order.village}, ${order.upazila}, ${order.district}`}</L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Bangladesh Administrative:</L>
                  <L as="td" colSpan={3}>
                    {order.village}, Upazila: {order.upazila}, District: {order.district}, Division: {order.division}
                  </L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Rooftop / Site Type:</L>
                  <L as="td">{config.configuration?.rooftopType?.toUpperCase() || 'CONCRETE'}</L>
                  <L as="td" className="doc-label">Rooftop Area Available:</L>
                  <L as="td">{sizing.availableRoofAreaSqFt || config.configuration?.rooftopAreaSqFt || 'N/A'} sq ft</L>
                </L>
              </L>
            </L>
          </L>

          {/* Technical System Sizing */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">2. Engineering System Sizing & Energy Assumptions</L>
            <L as="table" className="doc-table">
              <L as="tbody">
                <L as="tr">
                  <L as="td" className="doc-label">System Type:</L>
                  <L as="td"><L as="strong">{config.configuration?.system?.toUpperCase() || 'ON-GRID'}</L></L>
                  <L as="td" className="doc-label">Total Installed Capacity:</L>
                  <L as="td"><L as="strong">{sizing.totalSystemCapacityKwp || sizing.solarCapacityKwp} kWp</L></L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">PV Panel Assembly:</L>
                  <L as="td">{sizing.panelCount} × {sizing.panelWattage || 550}W Monocrystalline Modules</L>
                  <L as="td" className="doc-label">Required Rooftop Area:</L>
                  <L as="td">{sizing.requiredRoofAreaSqFt} sq ft (Area Sufficient: {sizing.roofAreaSufficient ? 'YES' : 'SITE SURVEY REQUIRED'})</L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Power Inverter:</L>
                  <L as="td">{sizing.inverterCapacityKw} kW Grid-Synchronized / Dual MPPT</L>
                  <L as="td" className="doc-label">Storage Capacity:</L>
                  <L as="td">{sizing.batteryCapacityKwh ? `${sizing.batteryCapacityKwh} kWh (${sizing.batteryCount} Units)` : 'Direct Grid-Tied (No Battery)'}</L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Expected Daily Generation:</L>
                  <L as="td">{estimate.generationEstimates?.dailyKwh} kWh/day</L>
                  <L as="td" className="doc-label">Expected Monthly Generation:</L>
                  <L as="td">{estimate.generationEstimates?.monthlyKwh} kWh/month</L>
                </L>
              </L>
            </L>
          </L>

          {/* Electrical Load Schedule */}
          {loads.length > 0 && (
            <L as="div" className="doc-section">
              <L as="h3" className="doc-section-title">3. Connected Electrical Load Schedule</L>
              <L as="table" className="doc-table-bordered">
                <L as="thead">
                  <L as="tr">
                    <L as="th">Appliance</L>
                    <L as="th">Category</L>
                    <L as="th">Rated Power (W)</L>
                    <L as="th">Surge (W)</L>
                    <L as="th">Qty</L>
                    <L as="th">Daily Hours</L>
                    <L as="th">Daily Consumption (kWh)</L>
                  </L>
                </L>
                <L as="tbody">
                  {loads.map((load: any, i: number) => (
                    <L as="tr" key={i}>
                      <L as="td">{load.name}</L>
                      <L as="td">{load.category}</L>
                      <L as="td">{load.ratedPowerW} W</L>
                      <L as="td">{load.surgePowerW} W</L>
                      <L as="td">{load.quantity}</L>
                      <L as="td">{load.dailyHours} hrs</L>
                      <L as="td">{load.dailyKwh} kWh</L>
                    </L>
                  ))}
                  <L as="tr" style={{ background: '#f7fafc', fontWeight: 'bold' }}>
                    <L as="td" colSpan={4}>Total Connected Demand</L>
                    <L as="td" colSpan={2}>{estimate.loadSummary?.totalConnectedLoadW} W ({estimate.loadSummary?.peakDemandKw} kW peak)</L>
                    <L as="td">{estimate.loadSummary?.totalDailyConsumptionKwh} kWh/day</L>
                  </L>
                </L>
              </L>
            </L>
          )}

          {/* Dynamic Bill of Materials (BOM) */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">4. Certified Bill of Materials (BOM) & Equipment Specifications</L>
            <L as="table" className="doc-table-bordered">
              <L as="thead">
                <L as="tr">
                  <L as="th">#</L>
                  <L as="th">Component</L>
                  <L as="th">Manufacturer / Brand</L>
                  <L as="th">Model / Specification</L>
                  <L as="th">Qty</L>
                  <L as="th">Unit Price (BDT)</L>
                  <L as="th">Total Price (BDT)</L>
                </L>
              </L>
              <L as="tbody">
                {bom.map((item: any, i: number) => (
                  <L as="tr" key={i}>
                    <L as="td">{item.itemNo || i + 1}</L>
                    <L as="td"><L as="strong">{item.component}</L></L>
                    <L as="td">{item.manufacturer}</L>
                    <L as="td">{item.specification || item.model}</L>
                    <L as="td">{item.quantity}</L>
                    <L as="td">{Number(item.unitPrice).toLocaleString()}</L>
                    <L as="td"><L as="strong">{Number(item.totalPrice).toLocaleString()}</L></L>
                  </L>
                ))}
              </L>
            </L>
          </L>

          {/* System Architecture Design */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">5. Electrical System Architecture & Protection Overview</L>
            <L as="div" style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', fontSize: '13px', lineHeight: '1.6' }}>
              <L as="div"><L as="strong">System Topology:</L> {systemDesign.architectureType || 'Standard Renewable Layout'}</L>
              <L as="div"><L as="strong">PV String Arrangement:</L> {systemDesign.pvArrayStrings || 'Configured in series-parallel arrays'}</L>
              <L as="div"><L as="strong">DC Operating Bus:</L> {systemDesign.operatingDcVoltage || 'Nominal 400V DC operating window'}</L>
              <L as="div"><L as="strong">Inverter Integration:</L> {systemDesign.inverterArrangement || 'Dual MPPT with automatic anti-islanding'}</L>
              <L as="div"><L as="strong">Energy Storage Coupling:</L> {systemDesign.storageArrangement || 'Lithium BMS RS485 communication'}</L>
              <L as="div"><L as="strong">Earthing & Lightning Protection:</L> {systemDesign.earthingAndGrounding || 'Dedicated earthing electrode (<5 Ohms)'}</L>
              <L as="div"><L as="strong">Utility Standard:</L> {systemDesign.gridConnectionStandard || 'Compliant with Bangladesh Net Metering Guidelines 2018'}</L>
            </L>
          </L>

          {/* Pricing & Commercial Terms */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">6. Commercial Quotation & Financial Summary</L>
            <L as="table" className="doc-table">
              <L as="tbody">
                <L as="tr">
                  <L as="td" className="doc-label">Equipment Subtotal:</L>
                  <L as="td">BDT {pricing.subtotal?.toLocaleString() || 'N/A'}</L>
                  <L as="td" className="doc-label">Installation & Commissioning:</L>
                  <L as="td">BDT {pricing.installation?.total?.toLocaleString() || 'N/A'}</L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Logistics, Delivery & Setup:</L>
                  <L as="td">BDT {((pricing.delivery || 0) + (pricing.setup || 0) + (pricing.documentation || 0)).toLocaleString()}</L>
                  <L as="td" className="doc-label">Promotional Discount:</L>
                  <L as="td" style={{ color: '#38a169' }}>- BDT {pricing.discounts?.toLocaleString() || 0}</L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Applicable VAT / Tax ({pricing.taxPercent || 5}%):</L>
                  <L as="td">BDT {pricing.taxes?.toLocaleString() || 0}</L>
                  <L as="td" className="doc-label" style={{ fontSize: '16px', color: '#2b6cb0' }}>Final Project Total:</L>
                  <L as="td" style={{ fontSize: '18px', fontWeight: 'bold', color: '#2b6cb0' }}>
                    BDT {Number(order.totalAmount || pricing.finalTotal).toLocaleString()}
                  </L>
                </L>
                <L as="tr">
                  <L as="td" className="doc-label">Payment Method Selected:</L>
                  <L as="td"><L as="strong">{order.paymentMethod?.toUpperCase()}</L></L>
                  <L as="td" className="doc-label">Current Payment Status:</L>
                  <L as="td"><L as="strong" style={{ color: order.paymentStatus === 'verified' ? '#38a169' : '#d69e2e' }}>{order.paymentStatus?.toUpperCase()}</L></L>
                </L>
              </L>
            </L>
          </L>

          {/* Standard Installation Procedure & Safety Guidelines */}
          <L as="div" className="doc-section">
            <L as="h3" className="doc-section-title">7. Safety Standards, Installation Procedure & Warranty Notes</L>
            <L as="ol" style={{ fontSize: '12px', color: '#4a5568', paddingLeft: '20px', lineHeight: '1.6' }}>
              <L as="li"><L as="strong">Structural Anchor:</L> Rail clamp fasteners are torqued to 12 Nm and pull-tested for 140 km/h wind gusts.</L>
              <L as="li"><L as="strong">DC Isolation:</L> Lockable DC rotary disconnect switch installed within line of sight of inverter.</L>
              <L as="li"><L as="strong">Ground Resistance:</L> Grounding pit earth resistance certified under 5.0 Ohms prior to energization.</L>
              <L as="li"><L as="strong">Anti-Islanding Protection:</L> Automatic grid disconnection under 0.1 seconds upon utility outage.</L>
              <L as="li"><L as="strong">Maintenance:</L> Clean solar panel glass monthly with clean water; annual electrical torque and thermography inspection included.</L>
            </L>
            <L as="div" style={{ marginTop: '12px', fontSize: '12px', fontStyle: 'italic', color: '#718096' }}>
              <L as="strong">Notice:</L> This preliminary engineering report is subject to physical rooftop azimuth, shadow trajectory, and structural load verification by a SolarAgent Pro certified field technician.
            </L>
          </L>

          {/* Signatures */}
          <L as="div" className="doc-signatures">
            <L as="div" style={{ textAlign: 'center', width: '220px' }}>
              <L as="div" style={{ borderBottom: '1px solid #718096', height: '40px' }}></L>
              <L as="small">Customer Signature & Date</L>
            </L>
            <L as="div" style={{ textAlign: 'center', width: '220px' }}>
              <L as="div" style={{ borderBottom: '1px solid #718096', height: '40px' }}>
                <L as="span" style={{ fontFamily: 'monospace', color: '#2b6cb0' }}>Engr. SolarAgent Pro</L>
              </L>
              <L as="small">Certified Renewable Energy Engineer</L>
            </L>
          </L>
        </L>
      </L>
    </L>
  );
}
