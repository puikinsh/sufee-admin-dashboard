import { render as list, grid, metric, link, field, read, patch, t, edit } from './focus-common.js';
import { money, record } from './data/report-tools.js';

// Match the starter identities in src/components/crm-customers.html until the CRM is edited.
const seed = [
  {
    "id": "lead-0",
    "name": "Sarah Johnson",
    "company": "Tech Solutions Inc.",
    "status": "Active",
    "value": 15250
  },
  {
    "id": "lead-1",
    "name": "Michael Chen",
    "company": "Global Imports LLC",
    "status": "Pending",
    "value": 8900
  },
  {
    "id": "lead-2",
    "name": "Emma Wilson",
    "company": "Creative Agency",
    "status": "Active",
    "value": 22400
  },
  {
    "id": "lead-3",
    "name": "Robert Taylor",
    "company": "Retail Partners",
    "status": "Inactive",
    "value": 5600
  }
];
export function render(ctx) {
  const stages = ['New lead','Contacted','Proposal','Won','Lost'];
  const filter = field('Stage','stage','',[['','All'],...stages]);
  const model = {
    title:'Lead pipeline', columns:['Lead','Company','Deal value','Stage'],filters:[filter],
    rows() {
      const current = record('sufee.actions.v1.customers',seed);
      const saved = read('pipeline',{});
      const selected = filter.querySelector('select').value;
      return current.filter(item=>item && typeof item.name==='string').map((item,i)=>{
        const id = item.id || 'lead-'+i;
        const stage = saved[id] || ({Active:'Contacted',Inactive:'Lost'})[item.status] || stages[0];
        return {id,stage,amount:Number(item.value)||0,cells:[item.name,item.company,money(item.value),t(stage)]};
      }).filter(item=>!selected || selected===item.stage);
    },
    summary(rows) {
      const sum = group=>money(group.reduce((n,r)=>n+r.amount,0));
      return [grid(metric('Leads',rows.length),metric('Open pipeline',sum(rows.filter(r=>!['Won','Lost'].includes(r.stage)))),
        metric('Won',sum(rows.filter(r=>r.stage==='Won'))))];
    },
    controls:({id,cells,stage})=>[edit(cells[0],stage,stages,value=>model.update(()=>patch('pipeline',id,value))),
      link('View CRM lead','dashboard-crm.html?customer='+encodeURIComponent(id))],
  };
  list(ctx,model);
}
