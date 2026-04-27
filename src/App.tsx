import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Users, Play, Trophy, RotateCcw, Trash2, CheckCircle2, UserPlus, FileText, Upload, Settings2, X, Download, FileDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Player, Pairing, Round, TournamentState } from './types';
import { generatePairings, calculateBuchholz } from './utils';

const App: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [currentRoundNumber, setCurrentRoundNumber] = useState(0);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerRating, setNewPlayerRating] = useState('');
  const [tournamentStarted, setTournamentStarted] = useState(false);
  const [isManualSetup, setIsManualSetup] = useState(false);
  const [manualPairings, setManualPairings] = useState<Pairing[]>([]);
  const [selectedP1, setSelectedP1] = useState<string>('');
  const [selectedP2, setSelectedP2] = useState<string>('');
  const [totalRounds, setTotalRounds] = useState(5);
  const [isTournamentFinished, setIsTournamentFinished] = useState(false);

  // Standings calculation
  const standings = useMemo(() => {
    return [...players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.buchholz - a.buchholz;
    });
  }, [players]);

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    const newPlayer: Player = {
      id: Math.random().toString(36).substr(2, 9),
      name: newPlayerName.trim(),
      rating: parseInt(newPlayerRating) || 0,
      score: 0,
      buchholz: 0,
      opponents: [],
      colorHistory: [],
      hadBye: false,
    };
    setPlayers([...players, newPlayer]);
    setNewPlayerName('');
    setNewPlayerRating('');
  };

  const removePlayer = (id: string) => {
    if (tournamentStarted) return;
    setPlayers(players.filter(p => p.id !== id));
  };

  const startTournament = () => {
    if (players.length < 2) return;
    setTournamentStarted(true);
    nextRound();
  };

  const nextRound = () => {
    const nextNum = currentRoundNumber + 1;
    const updatedPlayers = calculateBuchholz(players, players);
    const newPairings = generatePairings(updatedPlayers, nextNum);
    
    const newRound: Round = {
      number: nextNum,
      pairings: newPairings,
      isCompleted: false,
    };
    
    setRounds([...rounds, newRound]);
    setCurrentRoundNumber(nextNum);
    setPlayers(updatedPlayers);
  };

  const updateResult = (pairingIndex: number, result: Pairing['result']) => {
    const updatedRounds = [...rounds];
    const currentRound = updatedRounds[currentRoundNumber - 1];
    currentRound.pairings[pairingIndex].result = result;
    setRounds(updatedRounds);
  };

  const completeRound = () => {
    const currentRound = rounds[currentRoundNumber - 1];
    const allResultsEntered = currentRound.pairings.every(p => p.result);
    
    if (!allResultsEntered) {
      alert('Vui lòng nhập đầy đủ kết quả các trận đấu!');
      return;
    }

    const updatedPlayers = [...players];
    currentRound.pairings.forEach(p => {
      if (p.white && p.black) {
        const wIdx = updatedPlayers.findIndex(pl => pl.id === p.white!.id);
        const bIdx = updatedPlayers.findIndex(pl => pl.id === p.black!.id);
        
        updatedPlayers[wIdx].opponents.push(p.black.id);
        updatedPlayers[bIdx].opponents.push(p.white.id);
        updatedPlayers[wIdx].colorHistory.push('W');
        updatedPlayers[bIdx].colorHistory.push('B');

        if (p.result === '1-0') updatedPlayers[wIdx].score += 1;
        else if (p.result === '0-1') updatedPlayers[bIdx].score += 1;
        else if (p.result === '0.5-0.5') {
          updatedPlayers[wIdx].score += 0.5;
          updatedPlayers[bIdx].score += 0.5;
        }
      } else if (p.white && !p.black) {
        // Bye
        const wIdx = updatedPlayers.findIndex(pl => pl.id === p.white!.id);
        updatedPlayers[wIdx].score += 1;
        updatedPlayers[wIdx].hadBye = true;
      }
    });

    const finalPlayers = calculateBuchholz(updatedPlayers, updatedPlayers);
    setPlayers(finalPlayers);
    
    const newRounds = [...rounds];
    newRounds[currentRoundNumber - 1].isCompleted = true;
    setRounds(newRounds);

    if (currentRoundNumber >= totalRounds) {
      setIsTournamentFinished(true);
    }
  };

  const resetTournament = () => {
    if (confirm('Bạn có chắc chắn muốn đặt lại giải đấu? Toàn bộ dữ liệu sẽ bị xóa.')) {
      setPlayers([]);
      setRounds([]);
      setCurrentRoundNumber(0);
      setTournamentStarted(false);
      setIsManualSetup(false);
      setManualPairings([]);
      setIsTournamentFinished(false);
      setTotalRounds(5);
    }
  };

  const addManualPairing = () => {
    if (!selectedP1) return;
    
    const p1 = players.find(p => p.id === selectedP1)!;
    const p2 = players.find(p => p.id === selectedP2) || null;

    const newPairing: Pairing = {
      white: p1,
      black: p2,
    };

    setManualPairings([...manualPairings, newPairing]);
    setSelectedP1('');
    setSelectedP2('');
  };

  const removeManualPairing = (index: number) => {
    setManualPairings(manualPairings.filter((_, i) => i !== index));
  };

  const startWithManualPairings = () => {
    const pairedPlayerIds = new Set<string>();
    manualPairings.forEach(p => {
      if (p.white) pairedPlayerIds.add(p.white.id);
      if (p.black) pairedPlayerIds.add(p.black.id);
    });

    if (pairedPlayerIds.size !== players.length) {
      alert('Vui lòng sắp xếp cặp đấu cho tất cả kỳ thủ!');
      return;
    }

    setTournamentStarted(true);
    setIsManualSetup(false);
    
    const newRound: Round = {
      number: 1,
      pairings: manualPairings,
      isCompleted: false,
    };
    
    setRounds([newRound]);
    setCurrentRoundNumber(1);
    setPlayers(calculateBuchholz(players, players));
  };

  const unpairedPlayers = players.filter(p => {
    return !manualPairings.some(mp => mp.white?.id === p.id || mp.black?.id === p.id);
  });

  const exportMatchToWord = (pairing: Pairing, roundNum: number, tableIdx: number) => {
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Match Record</title>
      <style>
        body { font-family: 'Times New Roman', serif; padding: 20px; }
        .header { text-align: center; font-weight: bold; font-size: 22pt; margin-bottom: 10px; text-transform: uppercase; }
        .sub-header { text-align: center; font-size: 14pt; margin-bottom: 30px; font-style: italic; }
        .info-section { margin-bottom: 20px; border-bottom: 1px solid #000; pb: 10px; }
        .match-details { border: 2px solid #000; padding: 20px; margin-bottom: 40px; }
        .player-row { font-size: 16pt; margin: 10px 0; }
        .result-box { margin-top: 20px; font-size: 18pt; font-weight: bold; text-align: center; border: 1px dashed #000; padding: 10px; }
        .signature-grid { margin-top: 80px; width: 100%; }
        .sig-col { text-align: center; width: 33%; vertical-align: top; }
      </style>
      </head>
      <body>
        <div class="header">BIÊN BẢN TRẬN ĐẤU</div>
        <div class="sub-header">Giải vô địch Cờ vua - XÃ NGUYỄN VIỆT KHÁI </div>
        
        <div class="info-section">
          <p><b>Vòng đấu:</b> ${roundNum} &nbsp;&nbsp;&nbsp;&nbsp; <b>Bàn số:</b> ${tableIdx + 1}</p>
          <p><b>Ngày thi đấu:</b> ${new Date().toLocaleDateString('vi-VN')}</p>
        </div>

        <div class="match-details">
          <div class="player-row"><b>Quân Trắng:</b> ${pairing.white?.name} (${pairing.white?.rating || '---'})</div>
          <div class="player-row"><b>Quân Đen:</b> ${pairing.black?.name || 'BYE'} (${pairing.black?.rating || '---'})</div>
          <div class="result-box">KẾT QUẢ: ${pairing.result || '....................'}</div>
        </div>

        <table class="signature-grid">
          <tr>
            <td class="sig-col"><b>Kỳ thủ Trắng</b><br><br><br><br>(Ký và ghi rõ họ tên)</td>
            <td class="sig-col"><b>Kỳ thủ Đen</b><br><br><br><br>(Ký và ghi rõ họ tên)</td>
            <td class="sig-col"><b>Trọng tài</b><br><br><br><br>(Ký tên)</td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Bien_ban_Vong_${roundNum}_Ban_${tableIdx + 1}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportRoundToWord = (round: Round) => {
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Pairing List</title>
      <style>
        body { font-family: 'Times New Roman', serif; padding: 20px; }
        .header { text-align: center; font-weight: bold; font-size: 20pt; margin-bottom: 5px; }
        .sub-header { text-align: center; font-size: 16pt; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid black; padding: 8px; text-align: center; }
        th { background-color: #f2f2f2; }
      </style>
      </head>
      <body>
        <div class="header">DANH SÁCH CẶP ĐẤU</div>
        <div class="sub-header">Vòng ${round.number}</div>
        
        <table>
          <thead>
            <tr>
              <th>Bàn</th>
              <th>Quân Trắng</th>
              <th>Điểm</th>
              <th>Kết quả</th>
              <th>Điểm</th>
              <th>Quân Đen</th>
            </tr>
          </thead>
          <tbody>
            ${round.pairings.map((p, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${p.white?.name}</td>
                <td>${p.white?.score}</td>
                <td>${p.result || 'vs'}</td>
                <td>${p.black?.score || ''}</td>
                <td>${p.black?.name || 'BYE'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Danh_sach_cap_dau_Vong_${round.number}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportResultsToWord = () => {
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Tournament Results</title>
      <style>
        body { font-family: 'Times New Roman', serif; padding: 20px; }
        .header { text-align: center; font-weight: bold; font-size: 22pt; margin-bottom: 5px; }
        .sub-header { text-align: center; font-size: 16pt; margin-bottom: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid black; padding: 10px; text-align: center; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .rank-1 { background-color: #fff7e6; font-weight: bold; }
      </style>
      </head>
      <body>
        <div class="header">KẾT QUẢ CHUNG CUỘC</div>
        <div class="sub-header">Giải vô địch Cờ vua - XÃ NGUYỄN VIỆT KHÁI<br>Tổng số vòng: ${totalRounds}</div>
        
        <table>
          <thead>
            <tr>
              <th>Hạng</th>
              <th>Họ và tên</th>
              <th>Elo</th>
              <th>Tổng điểm</th>
              <th>Hệ số Buchholz</th>
            </tr>
          </thead>
          <tbody>
            ${standings.map((p, i) => `
              <tr class="${i === 0 ? 'rank-1' : ''}">
                <td>${i + 1}</td>
                <td style="text-align: left;">${p.name}</td>
                <td>${p.rating || '---'}</td>
                <td><b>${p.score}</b></td>
                <td>${p.buchholz}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="margin-top: 50px; text-align: right;">
          <p><i>Ngày ........ tháng ........ năm 20....</i></p>
          <p style="margin-right: 50px;"><b>TRƯỞNG BAN TỔ CHỨC</b></p>
          <br><br><br>
          <p style="margin-right: 50px;">(Ký tên và đóng dấu)</p>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Ket_qua_chung_cuoc_Giai_dau.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const lines = content.split(/\r?\n/);
      const newPlayers: Player[] = [];

      lines.forEach(line => {
        if (!line.trim()) return;
        
        // Support CSV: Name,Rating
        const parts = line.split(',');
        const name = parts[0].trim();
        const rating = parts[1] ? parseInt(parts[1].trim()) : 0;

        if (name) {
          newPlayers.push({
            id: Math.random().toString(36).substr(2, 9) + Date.now(),
            name,
            rating: isNaN(rating) ? 0 : rating,
            score: 0,
            buchholz: 0,
            opponents: [],
            colorHistory: [],
            hadBye: false,
          });
        }
      });

      if (newPlayers.length > 0) {
        setPlayers(prev => [...prev, ...newPlayers]);
      }
    };
    reader.readAsText(file);
    // Reset input
    event.target.value = '';
  };

  return (
    <div className="min-h-screen bg-chess-bg text-chess-ink font-sans p-4 md:p-8 selection:bg-chess-gold selection:text-white">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-12 flex flex-col md:flex-row justify-between items-center md:items-end gap-4">
          <div>
            <h1 className="text-5xl font-bold tracking-tight uppercase italic font-serif text-chess-blue">
              TRƯỜNG TH RẠCH CHÈO
            </h1>
            <div className="flex items-center gap-2 mt-2">
              <span className="h-[1px] w-12 bg-chess-gold"></span>
              <p className="text-xs font-bold tracking-widest text-chess-gold uppercase font-mono">PHIÊN BẢN V 1.0</p>
            </div>
          </div>
          <div className="flex gap-4">
            {tournamentStarted && (
              <button 
                onClick={resetTournament}
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-chess-ink/10 rounded-full hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all font-bold text-xs uppercase shadow-sm"
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Player Management / Standings */}
          <div className="lg:col-span-4 space-y-8">
            <section className="chess-card p-6">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-chess-blue italic font-serif border-b border-chess-ink/5 pb-3">
                <Users size={20} className="text-chess-gold" /> Danh sách kỳ thủ
              </h2>
              
              {!tournamentStarted && (
                <div className="space-y-5 mb-8">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider">Tên kỳ thủ</label>
                    <input 
                      type="text" 
                      value={newPlayerName}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      placeholder="Nhập tên..."
                      className="w-full bg-chess-bg/50 border border-chess-ink/10 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-chess-gold/30 font-medium transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider">Elo / Rating</label>
                      <input 
                        type="number" 
                        value={newPlayerRating}
                        onChange={(e) => setNewPlayerRating(e.target.value)}
                        placeholder="1200"
                        className="w-full bg-chess-bg/50 border border-chess-ink/10 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-chess-gold/30 font-mono transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider">Số vòng đấu</label>
                      <input 
                        type="number" 
                        value={totalRounds}
                        onChange={(e) => setTotalRounds(Math.max(1, parseInt(e.target.value) || 1))}
                        placeholder="5"
                        className="w-full bg-chess-bg/50 border border-chess-ink/10 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-chess-gold/30 font-mono transition-all"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={addPlayer}
                    className="w-full py-3 bg-chess-blue text-white rounded-xl uppercase text-xs font-bold hover:bg-chess-ink transition-all shadow-lg shadow-chess-blue/20 flex items-center justify-center gap-2"
                  >
                    <UserPlus size={16} /> Thêm kỳ thủ
                  </button>

                  <div className="relative pt-2">
                    <input 
                      type="file" 
                      accept=".txt,.csv" 
                      onChange={handleFileUpload}
                      className="hidden" 
                      id="file-upload"
                    />
                    <label 
                      htmlFor="file-upload"
                      className="w-full py-2.5 border border-chess-blue/20 text-chess-blue rounded-xl uppercase text-[10px] font-bold hover:bg-chess-blue hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload size={14} /> Nhập từ file (.txt, .csv)
                    </label>
                  </div>
                </div>
              )}

              <div className="max-h-[350px] overflow-y-auto rounded-xl border border-chess-ink/5 bg-chess-bg/30">
                {players.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 opacity-30">
                    <Users size={32} strokeWidth={1} />
                    <p className="text-xs italic mt-2">Chưa có kỳ thủ nào</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="sticky top-0 bg-white/80 backdrop-blur-sm shadow-sm">
                      <tr className="text-[10px] uppercase font-bold text-chess-ink/40">
                        <th className="px-4 py-3">Kỳ thủ</th>
                        <th className="px-4 py-3 text-right">Rating</th>
                        {!tournamentStarted && <th className="px-4 py-3 text-right"></th>}
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {players.map((p) => (
                        <tr key={p.id} className="border-b border-chess-ink/5 hover:bg-chess-gold/5 transition-colors group">
                          <td className="px-4 py-3 font-medium">{p.name}</td>
                          <td className="px-4 py-3 text-right font-mono text-chess-ink/50">{p.rating || '-'}</td>
                          {!tournamentStarted && (
                            <td className="px-4 py-3 text-right">
                              <button 
                                onClick={() => removePlayer(p.id)} 
                                className="text-red-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {!tournamentStarted && players.length >= 2 && !isManualSetup && (
                <div className="space-y-4 mt-8">
                  <button 
                    onClick={startTournament}
                    className="w-full py-4 bg-chess-gold text-white rounded-2xl shadow-xl shadow-chess-gold/20 hover:scale-[1.02] active:scale-[0.98] transition-all uppercase font-black tracking-widest flex items-center justify-center gap-3"
                  >
                    <Play size={20} fill="currentColor" /> Bắt đầu tự động
                  </button>
                  <button 
                    onClick={() => setIsManualSetup(true)}
                    className="w-full py-3 bg-white border border-chess-blue/20 text-chess-blue rounded-2xl hover:bg-chess-blue hover:text-white transition-all uppercase font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <Settings2 size={16} /> Sắp xếp thủ công (Vòng 1)
                  </button>
                </div>
              )}
            </section>

            {isManualSetup && (
              <section className="chess-card p-6 border-2 border-chess-gold shadow-xl shadow-chess-gold/10">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold italic font-serif text-chess-blue">Sắp xếp Vòng 1</h2>
                  <button onClick={() => setIsManualSetup(false)} className="text-chess-ink/30 hover:text-chess-ink transition-colors"><X size={20} /></button>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider">Quân Trắng</label>
                      <select 
                        value={selectedP1}
                        onChange={(e) => setSelectedP1(e.target.value)}
                        className="w-full bg-chess-bg/50 border border-chess-ink/10 rounded-lg px-2 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-chess-gold/30 appearance-none transition-all"
                      >
                        <option value="">Chọn...</option>
                        {unpairedPlayers.map(p => (
                          <option key={p.id} value={p.id} disabled={p.id === selectedP2}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider">Quân Đen</label>
                      <select 
                        value={selectedP2}
                        onChange={(e) => setSelectedP2(e.target.value)}
                        className="w-full bg-chess-bg/50 border border-chess-ink/10 rounded-lg px-2 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-chess-gold/30 appearance-none transition-all"
                      >
                        <option value="">Chọn (Trống = Bye)</option>
                        {unpairedPlayers.map(p => (
                          <option key={p.id} value={p.id} disabled={p.id === selectedP1}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button 
                    onClick={addManualPairing}
                    disabled={!selectedP1}
                    className="w-full py-2.5 bg-chess-blue text-white rounded-xl uppercase text-[10px] font-bold disabled:opacity-20 hover:bg-chess-ink transition-all"
                  >
                    Xác nhận cặp đấu
                  </button>
                </div>

                <div className="space-y-3 mb-8">
                  <p className="text-[10px] uppercase font-bold text-chess-ink/40 tracking-wider flex items-center gap-2">
                    Cặp đấu đã chọn <span className="h-[1px] flex-1 bg-chess-ink/5"></span>
                  </p>
                  {manualPairings.length === 0 && <p className="text-[10px] italic opacity-40 text-center py-4 bg-chess-bg/30 rounded-lg border border-dashed border-chess-ink/10">Chưa có cặp đấu nào</p>}
                  <div className="space-y-2">
                    {manualPairings.map((p, i) => (
                      <div key={i} className="flex justify-between items-center text-xs p-3 bg-white border border-chess-ink/5 rounded-xl shadow-sm">
                        <div className="flex items-center gap-3">
                          <span className="w-5 h-5 flex items-center justify-center bg-chess-ink text-white rounded-md text-[8px]">M{i+1}</span>
                          <span className="font-semibold text-chess-blue">{p.white?.name}</span>
                          <span className="text-chess-ink/30 italic">vs</span>
                          <span className="font-semibold text-chess-blue">{p.black?.name || 'BYE'}</span>
                        </div>
                        <button onClick={() => removeManualPairing(i)} className="text-red-400 hover:text-red-600 transition-colors"><Trash2 size={12} /></button>
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={startWithManualPairings}
                  disabled={unpairedPlayers.length > 0 && manualPairings.length === 0}
                  className="w-full py-4 bg-chess-blue text-white rounded-2xl uppercase font-black tracking-[0.2em] text-xs hover:bg-chess-ink transition-all shadow-xl shadow-chess-blue/20"
                >
                  Khởi tranh giải đấu
                </button>
              </section>
            )}

            {tournamentStarted && (
              <section className="chess-card bg-chess-blue text-white shadow-2xl shadow-chess-blue/30 border-none relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                   <Trophy size={120} strokeWidth={1} />
                </div>
                <div className="relative z-10 p-6">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-chess-gold italic font-serif">
                    <Trophy size={20} /> Bảng xếp hạng
                  </h2>
                  <div className="space-y-1 font-mono text-xs">
                    <div className="grid grid-cols-6 text-[9px] uppercase font-bold text-white/40 mb-3 ml-2">
                      <div className="col-span-1">Hạng</div>
                      <div className="col-span-3">Kỳ thủ</div>
                      <div className="col-span-1 text-right">D</div>
                      <div className="col-span-1 text-right">BH</div>
                    </div>
                    {standings.map((p, idx) => (
                      <div key={p.id} className={`grid grid-cols-6 items-center px-3 py-2.5 rounded-lg border border-transparent transition-all ${idx === 0 ? 'bg-white/10 border-chess-gold/30 shadow-inner translate-x-1' : 'hover:bg-white/5'}`}>
                        <div className="col-span-1 text-[10px] font-bold flex items-center gap-2">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                        </div>
                        <div className="col-span-3 truncate font-medium">{p.name}</div>
                        <div className="col-span-1 text-right font-bold text-chess-gold">{p.score}</div>
                        <div className="col-span-1 text-right text-white/50">{p.buchholz}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Active Round / Pairings */}
          <div className="lg:col-span-8">
            {!tournamentStarted ? (
              <div className="h-full min-h-[600px] flex flex-col items-center justify-center border-4 border-dashed border-chess-ink/5 rounded-[40px] p-12 text-center bg-white/40 group hover:bg-white group-hover:border-chess-gold/10 transition-all">
                <div className="w-16 h-16 bg-chess-bg rounded-full flex items-center justify-center mb-6 shadow-sm border border-chess-ink/5 group-hover:scale-110 transition-transform">
                   <Users size={32} className="text-chess-blue opacity-40" />
                </div>
                <h3 className="text-3xl font-serif italic text-chess-blue mb-4">Sẵn sàng để bắt đầu?</h3>
                <p className="max-w-xs text-sm text-chess-ink/40 leading-relaxed">Vui lòng thêm ít nhất 2 kỳ thủ để hệ thống có thể sắp xếp các cặp đấu tự động theo hệ Thụy Sỹ.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Current Round Card */}
                <AnimatePresence mode="wait">
                  <motion.section 
                    key={currentRoundNumber}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="chess-card bg-white shadow-2xl shadow-chess-ink/10 relative"
                  >
                    {/* Visual Grid Background */}
                    <div className="absolute inset-0 pattern-grid opacity-[0.03] pointer-events-none"></div>

                    <div className="relative z-10 p-8">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6 border-b border-chess-ink/5 pb-8">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                             <div className="w-2 h-2 rounded-full bg-chess-gold animate-pulse"></div>
                             <span className="text-[10px] uppercase font-black text-chess-gold tracking-[0.2em]">Live Tournament</span>
                          </div>
                          <h2 className="text-5xl font-serif italic text-chess-blue font-bold">Vòng {currentRoundNumber}</h2>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <button 
                            onClick={() => exportRoundToWord(rounds[currentRoundNumber - 1])}
                            className="bg-chess-bg text-chess-blue p-3 aspect-square border border-chess-ink/5 rounded-2xl hover:bg-white hover:shadow-lg transition-all"
                            title="Xuất danh sách cặp đấu"
                          >
                            <FileDown size={20} />
                          </button>
                          
                          {isTournamentFinished ? (
                            <button 
                              onClick={exportResultsToWord}
                              className="px-8 py-3.5 bg-chess-gold text-white rounded-2xl font-black text-sm hover:scale-105 active:scale-95 shadow-xl shadow-chess-gold/30 transition-all flex items-center gap-3"
                            >
                              <Trophy size={18} fill="white" /> KẾT QUẢ CHUNG CUỘC
                            </button>
                          ) : rounds[currentRoundNumber - 1]?.isCompleted ? (
                            <button 
                              onClick={nextRound}
                              className="px-8 py-3.5 bg-chess-blue text-white rounded-2xl font-bold text-sm hover:bg-chess-ink hover:scale-105 active:scale-95 shadow-xl shadow-chess-blue/30 transition-all flex items-center gap-3"
                            >
                              TIẾP TỤC VÒNG {currentRoundNumber + 1} <Play size={18} fill="white" />
                            </button>
                          ) : (
                            <button 
                              onClick={completeRound}
                              className="px-8 py-3.5 border-2 border-chess-blue text-chess-blue rounded-2xl font-bold text-sm hover:bg-chess-blue hover:text-white transition-all flex items-center gap-3"
                            >
                              HOÀN THÀNH VÒNG <CheckCircle2 size={18} />
                            </button>
                          )}
                        </div>
                      </div>

                      {isTournamentFinished && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="mb-10 p-8 bg-chess-gold rounded-3xl text-white text-center shadow-xl shadow-chess-gold/20 relative"
                        >
                          <div className="absolute -top-4 -right-4 bg-white p-3 rounded-2xl shadow-lg border border-chess-gold/10">
                             <Trophy size={24} className="text-chess-gold" />
                          </div>
                          <h3 className="text-3xl font-serif italic font-bold mb-2 uppercase">Vinh danh nhà vô địch</h3>
                          <p className="text-sm opacity-80 font-mono tracking-widest uppercase">Giải đấu đã kết thúc thắng lợi sau {totalRounds} vòng đấu</p>
                        </motion.div>
                      )}

                      <div className="space-y-6">
                        {rounds[currentRoundNumber - 1]?.pairings.map((pairing, idx) => (
                          <div key={idx} className="group relative">
                            <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-0 group-hover:h-12 bg-chess-gold rounded-full transition-all duration-300"></div>
                            <div className="flex flex-col md:flex-row items-center gap-6 p-6 md:p-8 bg-chess-bg/40 border border-chess-ink/5 rounded-[32px] hover:bg-white hover:shadow-xl hover:border-chess-gold/10 transition-all">
                              
                              {/* White Player */}
                              <div className="flex-1 w-full text-center md:text-left">
                                <div className="flex items-center gap-4 justify-center md:justify-start mb-2">
                                  <div className="w-12 h-12 flex items-center justify-center bg-white border-2 border-chess-ink/10 rounded-2xl font-serif text-xl font-bold shadow-sm">W</div>
                                  <div>
                                    <p className="text-xl font-bold text-chess-blue leading-none">{pairing.white?.name}</p>
                                    <div className="flex items-center gap-2 mt-2 opacity-40 font-mono text-[10px] justify-center md:justify-start">
                                      <span>RATING: {pairing.white?.rating || '---'}</span>
                                      <span className="w-1 h-1 rounded-full bg-chess-ink/50"></span>
                                      <span>SCORE: {pairing.white?.score}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              {/* VS / Result Center */}
                              <div className="flex flex-col items-center justify-center gap-4 py-2 px-6 border-y md:border-y-0 md:border-x border-chess-ink/5 md:min-w-[180px]">
                                <div className="flex gap-1.5 focus-within:ring-2 ring-chess-gold/20 rounded-xl p-1 transition-all">
                                  {pairing.black ? (
                                    <>
                                      <button 
                                        onClick={() => updateResult(idx, '1-0')}
                                        disabled={rounds[currentRoundNumber - 1].isCompleted}
                                        className={`w-12 py-2 text-[11px] font-black rounded-lg border transition-all ${pairing.result === '1-0' ? 'bg-chess-blue text-white shadow-lg shadow-chess-blue/30 border-chess-blue' : 'bg-white border-chess-ink/10 hover:border-chess-blue/30'}`}
                                      >
                                        1-0
                                      </button>
                                      <button 
                                        onClick={() => updateResult(idx, '0.5-0.5')}
                                        disabled={rounds[currentRoundNumber - 1].isCompleted}
                                        className={`w-12 py-2 text-[11px] font-black rounded-lg border transition-all ${pairing.result === '0.5-0.5' ? 'bg-chess-blue text-white shadow-lg shadow-chess-blue/30 border-chess-blue' : 'bg-white border-chess-ink/10 hover:border-chess-blue/30'}`}
                                      >
                                        ½-½
                                      </button>
                                      <button 
                                        onClick={() => updateResult(idx, '0-1')}
                                        disabled={rounds[currentRoundNumber - 1].isCompleted}
                                        className={`w-12 py-2 text-[11px] font-black rounded-lg border transition-all ${pairing.result === '0-1' ? 'bg-chess-blue text-white shadow-lg shadow-chess-blue/30 border-chess-blue' : 'bg-white border-chess-ink/10 hover:border-chess-blue/30'}`}
                                      >
                                        0-1
                                      </button>
                                    </>
                                  ) : (
                                    <div className="px-4 py-2 bg-green-50 text-green-700 rounded-xl border border-green-200 text-[10px] font-black tracking-widest uppercase flex items-center gap-2">
                                       <CheckCircle2 size={12} /> BỨC PHÁ (BYE)
                                    </div>
                                  )}
                                </div>
                                {pairing.black && (
                                  <button 
                                    onClick={() => exportMatchToWord(pairing, currentRoundNumber, idx)}
                                    className="flex items-center gap-2 text-[9px] uppercase font-bold text-chess-blue/40 hover:text-chess-gold transition-colors py-1 px-3 bg-white rounded-full border border-chess-ink/5"
                                  >
                                    <FileDown size={12} /> Biên bản trận bàn {idx + 1}
                                  </button>
                                )}
                              </div>

                              {/* Black Player */}
                              <div className="flex-1 w-full text-center md:text-right">
                                <div className="flex items-center gap-4 justify-center md:justify-end mb-2 flex-row-reverse">
                                  <div className="w-12 h-12 flex items-center justify-center bg-chess-ink text-white border-2 border-chess-ink/10 rounded-2xl font-serif text-xl font-bold shadow-sm">B</div>
                                  <div>
                                    <p className="text-xl font-bold text-chess-blue leading-none">{pairing.black?.name || '---'}</p>
                                    <div className="flex items-center gap-2 mt-2 opacity-40 font-mono text-[10px] justify-center md:justify-end">
                                      <span>SCORE: {pairing.black?.score || 0}</span>
                                      <span className="w-1 h-1 rounded-full bg-chess-ink/50"></span>
                                      <span>RATING: {pairing.black?.rating || '---'}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.section>
                </AnimatePresence>

                {/* History */}
                <section className="chess-card p-8 border-none bg-white shadow-lg shadow-chess-ink/5">
                  <h3 className="text-xl font-bold mb-8 flex items-center gap-2 text-chess-blue italic font-serif opacity-60">
                    <FileText size={22} className="text-chess-gold" /> Lịch sử vòng đấu
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {rounds.map((r, i) => (
                      <button 
                        key={i} 
                        onClick={() => r.isCompleted && setCurrentRoundNumber(r.number)}
                        className={`p-5 rounded-[24px] border-2 text-center transition-all group ${currentRoundNumber === r.number ? 'bg-chess-blue border-chess-blue text-white shadow-xl shadow-chess-blue/30' : r.isCompleted ? 'bg-white border-chess-ink/5 hover:border-chess-gold text-chess-blue' : 'bg-chess-bg border-transparent opacity-50 cursor-not-allowed'}`}
                      >
                        <p className={`text-[9px] uppercase font-black tracking-widest mb-2 ${currentRoundNumber === r.number ? 'text-white/40' : 'text-chess-ink/30'}`}>Round</p>
                        <p className="text-3xl font-serif italic font-black line-height-none">{r.number}</p>
                        <div className={`mt-3 inline-flex items-center gap-1 text-[8px] font-bold uppercase px-2 py-0.5 rounded-full ${r.isCompleted ? 'bg-green-100 text-green-700' : 'bg-chess-gold/10 text-chess-gold'}`}>
                          {r.isCompleted ? 'Xong' : 'Đang đấu'}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
