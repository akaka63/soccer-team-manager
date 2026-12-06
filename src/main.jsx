import React from 'react';
import { createRoot } from 'react-dom/client';
import { Manager } from './app.jsx';
import './style.css';

function App() {
  return <>
    <main className="wrap">
      <header className="apphead">
        <div className="head-controls">
          <span className="icon" aria-hidden="true">♜</span>
          <a className="source-link" href="https://github.com/akaka63/soccer-team-manager">GitHub</a>
        </div>
        <div><h1>サッカー監督・チーム経営ゲーム</h1><p>編成と補強を決め、リーグ優勝を目指す。</p></div>
      </header>
      <Manager />
    </main>
    <footer className="wrap footer">入力や進行状況はページの再読み込みでリセットされます。</footer>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
