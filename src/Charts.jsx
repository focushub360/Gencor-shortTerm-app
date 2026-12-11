import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty } from './ui.jsx';

const palette = ['#2858d7','#0f807a','#7957c7','#b86b19','#be4865','#507490'];
const definitions = [
  ['trend','Date-wise Rejection Trend','line'],
  ['defects','Defect-wise Rejection Analysis','bar'],
  ['shifts','Shift-wise Rejection Distribution','pie'],
  ['machines','Machine-wise Rejection Analysis','bar'],
  ['employees','Employee-wise Rejection Summary','bar'],
  ['areas','Area-wise Rejection Distribution','pie'],
];
export default function Charts({ charts }) {
  return <div className="grid gap-4 xl:grid-cols-2">{definitions.map(([key,label,type]) => {
    const entries = charts[key];
    const data = type === 'pie' ? entries.filter(item => item.value > 0) : entries;
    return <section className="panel p-4 sm:p-5" key={key}><h2 className="mb-4">{label}</h2>
      {!data.length || (key === 'defects' && !data.some(item => item.value)) ? <Empty>No rejection data for this chart.</Empty> :
        type === 'bar' ? <div className="chart-scroll" tabIndex={0} role="region" aria-label={label}>
          <ResponsiveContainer width="100%" height={Math.max(160, data.length * 33)}>
            <BarChart data={data} layout="vertical" margin={{ right: 14 }}><CartesianGrid horizontal={false} stroke="#e2e8f0"/>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 10 }} interval={0}/>
              <Tooltip/><Bar dataKey="value" name="Rejected" fill={palette[0]} radius={[0,4,4,0]} maxBarSize={18} isAnimationActive={false}/>
            </BarChart>
          </ResponsiveContainer>
        </div> : type === 'line' ? <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data}><CartesianGrid stroke="#e2e8f0" vertical={false}/><XAxis dataKey="name" tick={{ fontSize: 10 }}/>
            <YAxis width={35} allowDecimals={false} tick={{ fontSize: 11 }}/><Tooltip/>
            <Line dataKey="value" name="Rejected" stroke={palette[0]} strokeWidth={2} isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer> : <div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart><Tooltip/><Pie data={data} dataKey="value" nameKey="name" innerRadius={46} outerRadius={73} isAnimationActive={false}>
              {data.map(({ name }, index) => <Cell key={name} fill={palette[index % palette.length]}/>)}
            </Pie></PieChart>
          </ResponsiveContainer>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">{data.map(({ name,value }, index) =>
            <li className="flex items-center gap-1.5" key={name}><span className="size-2 rounded-full" style={{ background: palette[index % palette.length] }}/>{name} · {value.toLocaleString()}</li>)}</ul>
        </div>}
    </section>;
  })}</div>;
}
