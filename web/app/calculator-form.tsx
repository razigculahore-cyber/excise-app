import type { Estimate } from "./workspace";

function Preload({ estimate, editing }: { estimate: Estimate; editing: boolean }) {
  return <>
    {editing ? <section className="estimate-edit-panel" aria-labelledby="editEstimateHeading">
      <div><h2 id="editEstimateHeading">Editing estimate #{estimate.id}</h2><p id="editEstimateStatus" role="status">All changes saved</p></div>
      <a href="/estimates">Back to saved estimates</a>
      <label htmlFor="editEstimateTitle">Estimate title<input id="editEstimateTitle" defaultValue={estimate.title} maxLength={120} /></label>
    </section> : <div className="loaded-banner" role="status">
      <span>Opened saved estimate <strong>{estimate.title}</strong> from {estimate.created_at}. Save estimate creates a copy.</span>
      <a href="/">Start fresh</a>
    </div>}
    <div id="preload" hidden data-edit-id={editing ? estimate.id : undefined}>{JSON.stringify(estimate.inputs)}</div>
  </>;
}

export function CalculatorForm({ userId, preload, editing }: { userId: number; preload?: Estimate; editing: boolean }) {
  return <>
<link rel="stylesheet" href="/static/css/calculator.css" precedence="calculator" />
<div className="calc" data-user={userId}>
  <div className="calc-main">
<div className="page-head">
  <div>
    <p className="eyebrow">Excise &amp; Taxation</p>
    <h1>Fee calculator</h1>
    <p className="sub">Estimate vehicle registration, transfer and taxes. The breakdown updates as you enter details.</p>
  </div>
</div>

{preload && <Preload estimate={preload} editing={editing} />}

  <form id="form" autoComplete="off">
    <fieldset>
      <legend className="sr-only">Transaction details</legend>
      <div className="calc-section-heading" aria-hidden="true"><svg><use href="/static/img/calculator-icons.svg#transaction"></use></svg><span>Transaction details</span></div>
      <div className="seg" role="radiogroup" aria-label="Transaction category">
        <input type="radio" name="txn" id="txn-new" value="new" /><label htmlFor="txn-new">New registration</label>
        <input type="radio" name="txn" id="txn-nrt" value="nrt" /><label htmlFor="txn-nrt">New + transfer</label>
        <input type="radio" name="txn" id="txn-transfer" value="transfer" /><label htmlFor="txn-transfer">Transfer of ownership</label>
      </div>
    </fieldset>

    <fieldset>
      <legend className="sr-only">Vehicle information</legend>
      <div className="calc-section-heading" aria-hidden="true"><svg><use href="/static/img/calculator-icons.svg#vehicle"></use></svg><span>Vehicle information</span></div>
      <div className="seg" role="radiogroup" aria-label="Vehicle type">
        <input type="radio" name="vehicle" id="v-motorcycle" value="motorcycle" /><label htmlFor="v-motorcycle">Motor cycle</label>
        <input type="radio" name="vehicle" id="v-car" value="car" /><label htmlFor="v-car">Motor car</label>
        <input type="radio" name="vehicle" id="v-commercial" value="commercial" /><label htmlFor="v-commercial">Commercial</label>
        <input type="radio" name="vehicle" id="v-ev" value="ev" /><label htmlFor="v-ev">Electric</label>
      </div>
      <div className="row">
        <div className="field" id="grpMotorCycleSub">
          <label htmlFor="motorCycleSub">Motor cycle category</label>
          <select id="motorCycleSub"><option value="standard">Standard</option><option value="rickshaw">Rickshaw</option></select>
        </div>
        <div className="field" id="grpCommercialSub">
          <label htmlFor="commercialSub">Commercial category</label>
          <select id="commercialSub"><option value="standard">Standard commercial</option><option value="htv">HTV</option><option value="tractor">Tractor</option></select>
        </div>
        <div className="field" id="grpCC">
          <label htmlFor="cc">Engine capacity (cc)</label>
          <input type="number" id="cc" min="0" step="1" inputMode="numeric" placeholder="e.g. 1300" />
        </div>
        <div className="field" id="grpKW">
          <label htmlFor="kw">Motor rating (kW)</label>
          <input type="number" id="kw" min="0" step="0.1" inputMode="decimal" placeholder="e.g. 80" />
          <span className="hint" id="ccEquiv"></span>
        </div>
        <div className="field" id="grpWeight">
          <label htmlFor="ladenWeight">Laden weight (kg)</label>
          <input type="number" id="ladenWeight" min="0" step="1" inputMode="numeric" placeholder="e.g. 7500" />
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend className="sr-only">Vehicle value</legend>
      <div className="calc-section-heading" aria-hidden="true"><svg><use href="/static/img/calculator-icons.svg#value"></use></svg><span>Vehicle value</span></div>
      <div className="row">
        <div className="field">
          <label htmlFor="invoiceValue">Invoice value (PKR)</label>
          <input type="number" id="invoiceValue" min="0" step="1" inputMode="numeric" />
          <span className="hint" id="invoiceHint"></span>
        </div>
        <div className="field">
          <label htmlFor="advanceTax">Advance tax (PKR)</label>
          <input type="number" id="advanceTax" min="0" step="1" inputMode="numeric" />
        </div>
        <div className="field calc-computed">
          <span className="lbl">Total value used</span>
          <span className="computed" id="totalValueOut">Rs 0</span>
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend className="sr-only">Owner information</legend>
      <div className="calc-section-heading" aria-hidden="true"><svg><use href="/static/img/calculator-icons.svg#owner"></use></svg><span>Owner information</span></div>
      <div className="row">
        <div className="field">
          <span className="lbl">Tax status</span>
          <div className="seg" role="radiogroup" aria-label="Tax status">
            <input type="radio" name="taxStatus" id="ts-filer" value="filer" /><label htmlFor="ts-filer">Filer</label>
            <input type="radio" name="taxStatus" id="ts-non" value="nonfiler" /><label htmlFor="ts-non">Non-filer</label>
          </div>
        </div>
        <div className="field">
          <label htmlFor="owner">Owner type</label>
          <select id="owner"><option value="1st">1st owner</option><option value="2nd">2nd owner</option></select>
        </div>
      </div>
      <div className="row">
        <div className="field">
          <span className="lbl">CVT applicable</span>
          <div className="seg" role="radiogroup" aria-label="CVT applicable">
            <input type="radio" name="cvt" id="cvt-yes" value="yes" /><label htmlFor="cvt-yes">Yes</label>
            <input type="radio" name="cvt" id="cvt-no" value="no" /><label htmlFor="cvt-no">No</label>
          </div>
        </div>
        <div className="field">
          <span className="lbl">HPA (financed vehicle)</span>
          <div className="seg" role="radiogroup" aria-label="HPA">
            <input type="radio" name="hpa" id="hpa-yes" value="yes" /><label htmlFor="hpa-yes">Yes</label>
            <input type="radio" name="hpa" id="hpa-no" value="no" /><label htmlFor="hpa-no">No</label>
          </div>
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend className="sr-only">Registration and relevant dates</legend>
      <div className="calc-section-heading" aria-hidden="true"><svg><use href="/static/img/calculator-icons.svg#dates"></use></svg><span>Registration and relevant dates</span></div>
      <div className="row">
        <div className="field">
          <label htmlFor="invoiceDate" id="invoiceDateLabel">Invoice date</label>
          <input type="date" id="invoiceDate" />
        </div>
        <div className="field">
          <label htmlFor="regDate" id="regDateLabel">Registration date</label>
          <input type="date" id="regDate" />
        </div>
      </div>
    </fieldset>
  </form>
  </div>

  <aside className="voucher-col" id="breakdown" aria-labelledby="calc-summary-title">
    <ul id="warnings" role="status" hidden></ul>
    <section className="voucher">
      <div className="v-head">
        <div className="calc-summary-heading">
          <h2 id="calc-summary-title">Fee breakdown</h2>
          <span className="calc-badge">Estimate only</span>
        </div>
        <p id="summaryLine">—</p>
        <div className="total"><span>Estimated total · PKR</span><strong id="total" role="status" aria-atomic="true">Rs 0</strong></div>
      </div>
      <div className="v-body">
        <dl className="chips" id="chips"></dl>
        <div className="tablewrap">
          <table className="lines">
            <thead><tr><th scope="col" className="sr">#</th><th scope="col">Fee or tax</th><th scope="col">Amount (PKR)</th></tr></thead>
            <tbody id="lines"></tbody>
          </table>
        </div>
        <div className="actions">
          <button type="button" id="saveBtn">{preload && editing ? "Save changes" : "Save estimate"}</button>
          <button type="button" className="ghost" id="copyBtn">Copy breakdown</button>
          <button type="button" className="ghost" id="printBtn">Print</button>
          <button type="button" className="ghost" id="resetBtn">Reset to example</button>
        </div>
      </div>
    </section>
    <p className="note">Estimate only. Confirm final amounts with the Excise &amp; Taxation office.</p>
  </aside>
</div>

<div className="mbar"><a href="#breakdown">See breakdown ↓</a><strong id="mobileTotal">Rs 0</strong></div>

  </>;
}
