import React, { useState } from 'react';
import { clamp, Field, Metric, random, yen } from './ui.jsx';

const teamNames=['みなとFC','北丘ユナイテッド','青葉シティ','白波アスレチック','東雲SC','西峰ローヴァーズ'];
const surnames=['朝倉','井沢','瀬戸','相原','南野','橘','桐山','若松','野上','黒瀬','石渡','神崎','木戸','藤沢','大庭','榎本','水原','坂井','百瀬','新田','秋月','松永','柳瀬','高城','有馬','宮前','片岡','葉山','藤野','成瀬','高峰','雨宮','桜庭','今井','川瀬','北原','山城','飯島'];
const positions=['GK','DF','MF','FW'];
const formations={'4-4-2':[1,4,4,2],'4-3-3':[1,4,3,3],'3-5-2':[1,3,5,2]};
const tactics={'balanced':'バランス','press':'前線プレス','counter':'カウンター'};

function playerPrice(player) {
  return Math.round((player.skill - 28) * 90000);
}

function pickLineup(squad, formation) {
  return positions.flatMap((pos, i) => squad
    .filter(player => player.pos === pos)
    .sort((a, b) => (b.skill - b.fatigue * .45) - (a.skill - a.fatigue * .45))
    .slice(0, formations[formation][i])
    .map(player => player.id));
}

function leagueFixtures(numberOfTeams) {
  const rotation = Array.from({ length: numberOfTeams }, (_, i) => i);
  const first = [];
  for (let turn = 0; turn < rotation.length - 1; turn++) {
    first.push(rotation.slice(0, rotation.length / 2).map((a, i) => {
      const b = rotation[rotation.length - 1 - i];
      return (turn + i) % 2 ? [b, a] : [a, b];
    }));
    rotation.splice(1, 0, rotation.pop());
  }
  return [...first, ...first.map(matches => matches.map(([a, b]) => [b, a]))];
}

const fixtures = leagueFixtures(teamNames.length);
const rank = teams => [...teams].sort((a, b) => b.points - a.points ||
  (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.id - b.id);

function newSeason() {
  let nextId = 0;
  const makePlayers = counts => counts.flatMap((count, j) => Array.from({ length: count }, () => ({
    name: surnames[nextId], id: ++nextId, pos: positions[j], skill: Math.round(random(52, 81)), fatigue: 0, xp: 0,
  })));
  const squad = makePlayers([2, 6, 6, 4]);
  const market = makePlayers([1, 2, 2, 2]);
  const teams = teamNames.map((name, id) => ({ id, name, skill: Math.round(random(59, 74)), wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 }));
  return { squad, market, teams, funds: 12000000, formation: '4-4-2', tactic: 'balanced', selected: pickLineup(squad, '4-4-2'), logs: [], message: '' };
}

function goals(expected) {
  const threshold = Math.exp(-expected);
  let count = 0;
  let chance = Math.random();
  while (chance > threshold) {
    count++;
    chance *= Math.random();
  }
  return count;
}

function playMatch(season) {
  const { logs, formation, tactic, selected } = season;
  if (logs.length >= fixtures.length) return season;
  const lineup = season.squad.filter(player => selected.includes(player.id));
  if (positions.some((pos, i) => lineup.filter(player => player.pos === pos).length !== formations[formation][i])) {
    return { ...season, message: '布陣で指定されたポジション別人数に合わせてスタメンを選んでください。' };
  }
  const teams = season.teams.map(team => ({ ...team }));
  const skill = lineup.reduce((sum, player) => sum + player.skill - player.fatigue * .35, 0) / 11;
  const attack = { balanced: 0, press: .38, counter: .10 }[tactic];
  const concede = { balanced: 0, press: .21, counter: -.22 }[tactic];
  let score;
  for (const [home, away] of fixtures[logs.length]) {
    const diff = ((home === 0 ? skill : teams[home].skill) - (away === 0 ? skill : teams[away].skill)) / 24;
    const h = goals(clamp(1.40 + diff + (home === 0 ? attack : away === 0 ? concede : 0), .25, 3.6));
    const a = goals(clamp(1.19 - diff + (away === 0 ? attack : home === 0 ? concede : 0), .25, 3.6));
    for (const [id, gf, ga] of [[home, h, a], [away, a, h]]) {
      const team = teams[id];
      team.gf += gf;
      team.ga += ga;
      if (gf > ga) { team.wins++; team.points += 3; }
      else if (gf === ga) { team.draws++; team.points++; }
      else team.losses++;
    }
    if (home === 0 || away === 0) {
      score = { own: home === 0 ? h : a, opponent: home === 0 ? a : h, club: teams[home === 0 ? away : home].name };
    }
  }

  const won = score.own > score.opponent;
  const squad = season.squad.map(player => {
    if (!selected.includes(player.id)) return { ...player, fatigue: Math.max(0, player.fatigue - 21) };
    const xp = player.xp + (won ? 3 : 2);
    const fatigue = Math.min(90, player.fatigue + (tactic === 'press' ? 19 : 13));
    return { ...player, fatigue, xp: xp % 6, skill: Math.min(99, player.skill + Math.floor(xp / 6)) };
  });
  const reward = won ? 1800000 : score.own === score.opponent ? 1200000 : 750000;
  const round = logs.length + 1;
  const log = '第' + round + '節　' + teamNames[0] + ' ' + score.own + '–' + score.opponent + ' ' + score.club + '　収入 ' + yen(reward);
  const place = rank(teams).findIndex(team => team.id === 0) + 1;
  const message = round === fixtures.length
    ? (place === 1 ? 'リーグ優勝！' : 'シーズン終了。最終順位は' + place + '位です。')
    : '';
  return { ...season, squad, teams, funds: season.funds + reward, logs: [log, ...logs], message };
}

export function Manager() {
  const [season, setSeason] = useState(newSeason);
  const [position, setPosition] = useState('all');
  const { squad, market, teams, funds, formation, tactic, selected, logs, message } = season;
  const standings = rank(teams);
  const nextMatch = fixtures[logs.length]?.find(pair => pair.includes(0));
  const opponent = nextMatch && teams[nextMatch.find(id => id !== 0)].name;
  const breakdown = positions.map((pos, i) => pos + ' ' +
    squad.filter(player => player.pos === pos && selected.includes(player.id)).length + '/' + formations[formation][i]).join('　');

  function selectLineup(value) {
    setSeason({ ...season, formation: value, selected: pickLineup(squad, value), message: '' });
  }

  function trade(player, selling) {
    const price = playerPrice(player);
    if (!selling && funds < price) {
      setSeason({ ...season, message: '獲得資金が不足しています。' });
      return;
    }
    if (selling) {
      const minimum = Math.min(...Object.values(formations).map(counts => counts[positions.indexOf(player.pos)]));
      if (squad.filter(teammate => teammate.pos === player.pos).length <= minimum) {
        setSeason({ ...season, message: '試合に必要な選手数を確保してください。' });
        return;
      }
      setSeason({ ...season, funds: funds + Math.round(price * .65),
        squad: squad.filter(member => member.id !== player.id), market: [...market, player],
        selected: selected.filter(id => id !== player.id), message: player.name + 'を売却しました。' });
    } else {
      setSeason({ ...season, funds: funds - price, squad: [...squad, player],
        market: market.filter(member => member.id !== player.id), message: player.name + 'を獲得しました。' });
    }
  }

  return <>
    <div className="metrics">
      <Metric label="節">{logs.length} / {fixtures.length}</Metric>
      <Metric label="クラブ資金">{yen(funds)}</Metric>
      <Metric label="順位">{standings.findIndex(team => team.id === 0) + 1} 位</Metric>
    </div>
    <section className="panel stack match-panel">
      <h2>{opponent ? '次の試合 · ' + opponent : 'シーズン終了'}</h2>
      <div className="fields">
        <Field label="フォーメーション"><select value={formation} onChange={event => selectLineup(event.target.value)}>
          {Object.keys(formations).map(name => <option key={name}>{name}</option>)}
        </select></Field>
        <Field label="戦術"><select value={tactic} onChange={event => setSeason({ ...season, tactic: event.target.value })}>
          {Object.entries(tactics).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></Field>
      </div>
      <div className="row">
        <button className="primary" disabled={!nextMatch} onClick={() => setSeason(playMatch(season))}>試合を進める</button>
        <button onClick={() => selectLineup(formation)}>スタメン自動選択</button>
        <button onClick={() => setSeason(newSeason())}>新シーズン</button>
      </div>
      <p className="muted">{breakdown}</p>
      <p className="status" aria-live="polite">{message || logs[0] || 'リーグ戦は全10節です。'}</p>
    </section>
    <div className="split club-panels">
      <section className="panel">
        <div className="panel-head roster-tools"><h2>所属選手</h2>
          <Field label="ポジション"><select value={position} onChange={event => setPosition(event.target.value)}>
            <option value="all">全ポジション</option>{positions.map(role => <option key={role}>{role}</option>)}
          </select></Field></div>
        <div className="scroll" tabIndex={0}><table>
          <thead><tr><th>先発</th><th>選手</th><th>位置</th><th>能力</th><th>疲労</th><th>売却</th></tr></thead>
          <tbody>{squad.filter(player => position === 'all' || player.pos === position).map(player => {
            const sale = yen(Math.round(playerPrice(player) * .65));
            return <tr key={player.id}>
              <td><input type="checkbox" aria-label={player.name + 'を先発'} checked={selected.includes(player.id)} onChange={event =>
                setSeason({ ...season, selected: event.target.checked ? [...selected, player.id] : selected.filter(id => id !== player.id) })
              } /></td><td>{player.name}</td><td>{player.pos}</td><td>{player.skill}</td><td>{player.fatigue}%</td>
              <td><button aria-label={player.name + 'を' + sale + 'で売却'} onClick={() => trade(player, true)}>{sale}</button></td>
            </tr>;
          })}</tbody>
        </table></div>
      </section>
      <div>
        <section className="panel">
          <h2>順位表</h2>
          <div className="scroll" tabIndex={0}><table>
            <thead><tr><th>位</th><th>クラブ</th><th>勝点</th><th>勝</th><th>分</th><th>負</th><th>得失差</th></tr></thead>
            <tbody>{standings.map((team, i) => <tr key={team.id}>
              <td>{i + 1}</td><td>{team.id === 0 ? <strong>{team.name}</strong> : team.name}</td><td>{team.points}</td>
              <td>{team.wins}</td><td>{team.draws}</td><td>{team.losses}</td><td>{team.gf - team.ga}</td>
            </tr>)}</tbody>
          </table></div>
        </section>
        <section className="panel">
          <h2>補強市場</h2>
          {market.length ? <div className="scroll" tabIndex={0}><table>
            <thead><tr><th>選手</th><th>位置</th><th>能力</th><th>獲得</th></tr></thead>
            <tbody>{market.map(player => {
              const cost = yen(playerPrice(player));
              return <tr key={player.id}><td>{player.name}</td><td>{player.pos}</td><td>{player.skill}</td>
                <td><button aria-label={player.name + 'を' + cost + 'で獲得'} onClick={() => trade(player, false)}>{cost}</button></td>
              </tr>;
            })}</tbody>
          </table></div> : <p className="muted">獲得できる選手はいません。</p>}
        </section>
      </div>
    </div>
    {logs.length > 0 && <section className="panel"><h2>試合履歴</h2><ul className="news">{logs.map(log => <li key={log}>{log}</li>)}</ul></section>}
  </>;
}
