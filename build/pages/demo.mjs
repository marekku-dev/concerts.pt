// Проба: живое расписание Primavera Sound Porto 2026. Есть только на localhost.
import { pt } from '../events.mjs';
import { readJSON, SITE } from '../config.mjs';
import { page } from '../layout.mjs';
import { timetableCard } from '../timetable.mjs';

export function demoPage() {
    const { look } = pt.find((e) => e.key === 'PRIMAVERA PORTO');
    const table = readJSON('timetables.json')['PRIMAVERA PORTO 2026'];
    const minutes = (days) => days.length * 1440;
    for (const l of ['en', 'pt']) page(l, { en: 'festival-demo', pt: 'festival-demo' }, {
        title: 'Festival demo', desc: '', h1: 'Primavera Sound Porto', look, index: false, events: [], image: `${SITE}/opengraph.png`,
        facts: `<dl><div class="fact"><dt>${l === 'pt' ? 'Datas' : 'Dates'}</dt><dd>${l === 'pt' ? '11–14 de junho de 2026' : 'June 11–14, 2026'}</dd></div><div class="fact"><dt>${l === 'pt' ? 'Local' : 'Where'}</dt><dd>Parque da Cidade, Porto</dd></div></dl>`,
        body: `<section class="month-group" style="background: #ffe95c">
		<h2 class="month-heading" style="color: #000">Проба: двигай время</h2>
		<p style="text-align: center; padding: 4px 0" id="demo-label"></p>
		<input type="range" id="demo-time" min="0" max="${minutes(table.days)}" step="5" value="2780" style="width: 100%" aria-label="Время">
		<script type="module">
			const start = Date.parse('${table.days[0].date}T00:00:00+01:00');
			const range = document.getElementById('demo-time');
			const go = () => {
				const at = new Date(start + range.value * 6e4);
				window.festivalNow = at.getTime();
				document.getElementById('demo-label').textContent = at.toLocaleString('ru', { timeZone: 'Europe/Lisbon', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
				dispatchEvent(new Event('festival-time'));
			};
			range.addEventListener('input', go);
			go();
		</script>
	</section>

	${timetableCard(table, look, l)}`,
    });
}
