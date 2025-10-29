export interface PaystubTemplateOptions {
  periodName?: string;
  leaveSummary?: any;
  payDate?: Date;
}

export const generatePaystubHTML = (
  record: any,
  benefits: any[] = [],
  deductions: any[] = [],
  options: PaystubTemplateOptions = {}
): string => {
  const periodName = options.periodName || record?.period_name || 'N/A';
  const leaveSummary = options.leaveSummary;
  const payDate = options.payDate ? options.payDate.toLocaleDateString() : new Date().toLocaleDateString();

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Paystub - ${periodName}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 24px 20px; max-width: 800px; margin: 0 auto; color: #111827; }
          .header { text-align: center; margin-bottom: 12px; }
          .header h1 { font-size: 18px; margin-bottom: 4px; }
          .header h2 { font-size: 14px; margin-bottom: 2px; }
          .sub { color: #6b7280; font-size: 12px; }
          .card { border: 1px solid #e5e7eb; border-radius: 6px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 12px; }
          .label { color: #6b7280; }
          .val { font-weight: 600; }
          .section-title { font-size: 14px; font-weight: 700; margin-bottom: 6px; }
          .section { margin-top: 12px; }
          .p4 { padding: 12px; }
          .mt4 { margin-top: 12px; }
          .col { display: flex; flex-direction: column; gap: 6px; }
          .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>TITO HR Management</h1>
          <h2>Paystub</h2>
          <div class="sub">${periodName}</div>
        </div>

        <div class="card p4">
          <div class="grid">
            <div><div class="label">Employee</div><div class="val">${record?.employee_name || 'N/A'}</div></div>
            <div><div class="label">Employee ID</div><div class="val">${record?.employee_id_number || record?.employee_id || 'N/A'}</div></div>
            <div><div class="label">Department</div><div class="val">${record?.department_name || 'N/A'}</div></div>
            <div><div class="label">Pay Date</div><div class="val">${payDate}</div></div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Salary Details</div>
          <div class="card p4">
            <div class="row"><span>Monthly Salary</span><span class="val">₱${Number(record?.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div class="row"><span>Total Work Hours</span><span class="val">${Number(record?.total_worked_hours || 0).toFixed(2)} hrs</span></div>
            <div class="row"><span>Overtime Hours</span><span class="val">${Number(record?.total_overtime_hours || 0).toFixed(2)} hrs</span></div>
            <div class="row"><span>Gross Pay</span><span class="val">₱${Number(record?.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
          </div>
        </div>

        <div class="two-col section">
          <div>
            <div class="section-title">Benefits</div>
            <div class="card p4 col">
              ${benefits && benefits.length > 0 ? benefits.map((benefit: any) => {
                const name = benefit.benefit_name || benefit.name || benefit.benefit_type_name || 'Benefit';
                const amount = Number(benefit.benefit_amount || benefit.amount || 0);
                return `<div class=\"row\"><span>${name}</span><span class=\"val\">+₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>`;
              }).join('') : `<div class=\"label\">No benefits</div>`}
              <div class="row" style="border-top:1px solid #e5e7eb; padding-top:8px;"><span>Total Benefits</span><span class="val">+₱${Number(record?.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            </div>
          </div>
          <div>
            <div class="section-title">Deductions</div>
            <div class="card p4 col">
              ${deductions && deductions.length > 0 ? deductions.map((deduction: any) => {
                const name = deduction.deduction_name || deduction.name || deduction.deduction_type_name || 'Deduction';
                const amount = Number(deduction.deduction_amount || deduction.amount || deduction.monthly_deduction || 0);
                return `<div class=\"row\"><span>${name}</span><span class=\"val\">-₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>`;
              }).join('') : `<div class=\"label\">No deductions</div>`}
              <div class="row" style="border-top:1px solid #e5e7eb; padding-top:8px;"><span>Total Deductions</span><span class="val">-₱${Number(record?.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Summary</div>
          <div class="card p4">
            <div class="row"><span>Gross Pay</span><span class="val">₱${Number(record?.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div class="row"><span>Benefits</span><span class="val">+₱${Number(record?.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div class="row"><span>Deductions</span><span class="val">-₱${Number(record?.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div class="row"><span>Net Pay</span><span class="val">₱${Number(record?.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            ${leaveSummary ? `
              <div style=\"border-top:1px solid #e5e7eb; margin-top:8px; padding-top:8px;\">
                <div class=\"row\"><span class=\"label\">Total Leave Days (this period)</span><span class=\"val\">${leaveSummary.total_leave_days || 0}</span></div>
                ${Array.isArray(leaveSummary.breakdown) && leaveSummary.breakdown.length > 0 ? `
                  <div class=\"col\">${leaveSummary.breakdown.map((it: any) => `<div class=\"row\"><span class=\"label\">${it.leave_type_name}</span><span class=\"val\">${it.days} day${it.days === 1 ? '' : 's'}</span></div>`).join('')}</div>
                ` : ''}
              </div>` : ''}
          </div>
        </div>

        <div class="sub" style="text-align:center; margin-top: 14px;">Generated on: ${new Date().toLocaleString()}</div>
      </body>
    </html>
  `;
};


