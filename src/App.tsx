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
        <div class="sub-header">Giải vô địch Cờ vua - Swiss Chess Assistant</div>
        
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
        <div class="sub-header">Giải vô địch Cờ vua - Swiss Chess Assistant<br>Tổng số vòng: ${totalRounds}</div>
        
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
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8 border-b border-[#141414] pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-bold tracking-tighter uppercase italic font-serif">
              Swiss Chess Assistant
            </h1>
            <p className="text-sm opacity-60 font-mono">Tournament Management System v1.0</p>
          </div>
          <div className="flex gap-4">
            {tournamentStarted && (
              <button 
                onClick={resetTournament}
                className="flex items-center gap-2 px-4 py-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors text-xs uppercase font-bold"
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Player Management / Standings */}
          <div className="lg:col-span-1 space-y-8">
            <section className="border border-[#141414] p-6 bg-white/50">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-[#141414] pb-2 italic font-serif">
                <Users size={20} /> Danh sách kỳ thủ
              </h2>
              
              {!tournamentStarted && (
                <div className="space-y-4 mb-6">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] uppercase font-bold opacity-50">Tên kỳ thủ</label>
                    <input 
                      type="text" 
                      value={newPlayerName}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      placeholder="Nhập tên..."
                      className="bg-transparent border-b border-[#141414] py-1 focus:outline-none font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] uppercase font-bold opacity-50">Elo / Rating (Tùy chọn)</label>
                    <input 
                      type="number" 
                      value={newPlayerRating}
                      onChange={(e) => setNewPlayerRating(e.target.value)}
                      placeholder="1200"
                      className="bg-transparent border-b border-[#141414] py-1 focus:outline-none font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] uppercase font-bold opacity-50">Số vòng đấu</label>
                    <input 
                      type="number" 
                      value={totalRounds}
                      onChange={(e) => setTotalRounds(Math.max(1, parseInt(e.target.value) || 1))}
                      placeholder="5"
                      className="bg-transparent border-b border-[#141414] py-1 focus:outline-none font-mono"
                    />
                  </div>
                  <button 
                    onClick={addPlayer}
                    className="w-full py-2 bg-[#141414] text-[#E4E3E0] uppercase text-xs font-bold hover:bg-opacity-90 transition-all flex items-center justify-center gap-2"
                  >
                    <UserPlus size={14} /> Thêm kỳ thủ
                  </button>

                  <div className="relative">
                    <input 
                      type="file" 
                      accept=".txt,.csv" 
                      onChange={handleFileUpload}
                      className="hidden" 
                      id="file-upload"
                    />
                    <label 
                      htmlFor="file-upload"
                      className="w-full py-2 border border-[#141414] text-[#141414] uppercase text-xs font-bold hover:bg-[#141414] hover:text-[#E4E3E0] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload size={14} /> Nhập từ file (.txt, .csv)
                    </label>
                    <p className="text-[8px] opacity-40 mt-1 text-center italic">Định dạng: Tên,Elo (mỗi người 1 dòng)</p>
                  </div>
                </div>
              )}

              <div className="max-h-[400px] overflow-y-auto font-mono text-sm">
                {players.length === 0 ? (
                  <p className="italic opacity-40 text-center py-4">Chưa có kỳ thủ nào</p>
                ) : (
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-[#141414] opacity-50 text-[10px] uppercase">
                        <th className="py-2">Tên</th>
                        <th className="py-2 text-right">Rating</th>
                        {!tournamentStarted && <th className="py-2 text-right">Xóa</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {players.map((p) => (
                        <tr key={p.id} className="border-b border-[#141414]/10 hover:bg-[#141414]/5">
                          <td className="py-2 font-medium">{p.name}</td>
                          <td className="py-2 text-right opacity-60">{p.rating || '-'}</td>
                          {!tournamentStarted && (
                            <td className="py-2 text-right">
                              <button onClick={() => removePlayer(p.id)} className="text-red-600 hover:scale-110 transition-transform">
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
                <div className="space-y-3 mt-6">
                  <button 
                    onClick={startTournament}
                    className="w-full py-4 border-2 border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-all uppercase font-black tracking-widest flex items-center justify-center gap-3"
                  >
                    <Play size={20} /> Bắt đầu tự động
                  </button>
                  <button 
                    onClick={() => setIsManualSetup(true)}
                    className="w-full py-3 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-all uppercase font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <Settings2 size={16} /> Sắp xếp thủ công (Vòng 1)
                  </button>
                </div>
              )}
            </section>

            {isManualSetup && (
              <section className="border border-[#141414] p-6 bg-white shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                <div className="flex justify-between items-center mb-4 border-b border-[#141414] pb-2">
                  <h2 className="text-xl font-bold italic font-serif">Sắp xếp Vòng 1</h2>
                  <button onClick={() => setIsManualSetup(false)} className="opacity-50 hover:opacity-100"><X size={18} /></button>
                </div>

                <div className="space-y-4 mb-6">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[8px] uppercase font-bold opacity-50">Quân Trắng</label>
                      <select 
                        value={selectedP1}
                        onChange={(e) => setSelectedP1(e.target.value)}
                        className="bg-transparent border border-[#141414] p-1 text-xs font-mono focus:outline-none"
                      >
                        <option value="">Chọn...</option>
                        {unpairedPlayers.map(p => (
                          <option key={p.id} value={p.id} disabled={p.id === selectedP2}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[8px] uppercase font-bold opacity-50">Quân Đen (hoặc Bye)</label>
                      <select 
                        value={selectedP2}
                        onChange={(e) => setSelectedP2(e.target.value)}
                        className="bg-transparent border border-[#141414] p-1 text-xs font-mono focus:outline-none"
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
                    className="w-full py-2 bg-[#141414] text-[#E4E3E0] uppercase text-[10px] font-bold disabled:opacity-30"
                  >
                    Thêm cặp đấu
                  </button>
                </div>

                <div className="space-y-2 mb-6">
                  <p className="text-[10px] uppercase font-bold opacity-50 border-b border-[#141414]/10 pb-1">Cặp đấu đã chọn</p>
                  {manualPairings.length === 0 && <p className="text-[10px] italic opacity-40 py-2">Chưa có cặp đấu nào</p>}
                  {manualPairings.map((p, i) => (
                    <div key={i} className="flex justify-between items-center text-xs font-mono bg-[#F9F9F8] p-2 border border-[#141414]/5">
                      <span>{p.white?.name} vs {p.black?.name || 'BYE'}</span>
                      <button onClick={() => removeManualPairing(i)} className="text-red-600"><X size={12} /></button>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={startWithManualPairings}
                  disabled={unpairedPlayers.length > 0 && manualPairings.length === 0}
                  className="w-full py-3 bg-[#141414] text-[#E4E3E0] uppercase font-black tracking-widest text-xs"
                >
                  Bắt đầu với cặp đấu này
                </button>
              </section>
            )}

            {tournamentStarted && (
              <section className="border border-[#141414] p-6 bg-[#141414] text-[#E4E3E0]">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-[#E4E3E0]/30 pb-2 italic font-serif">
                  <Trophy size={20} /> Bảng xếp hạng
                </h2>
                <div className="space-y-2 font-mono text-xs">
                  <div className="grid grid-cols-6 opacity-50 uppercase font-bold mb-2 pb-1 border-b border-[#E4E3E0]/10">
                    <div className="col-span-1">Hạng</div>
                    <div className="col-span-3">Kỳ thủ</div>
                    <div className="col-span-1 text-right">Điểm</div>
                    <div className="col-span-1 text-right">BH</div>
                  </div>
                  {standings.map((p, idx) => (
                    <div key={p.id} className="grid grid-cols-6 py-1 border-b border-[#E4E3E0]/5 hover:bg-white/5">
                      <div className="col-span-1 opacity-50">{idx + 1}</div>
                      <div className="col-span-3 truncate font-bold">{p.name}</div>
                      <div className="col-span-1 text-right text-yellow-400">{p.score}</div>
                      <div className="col-span-1 text-right opacity-60">{p.buchholz}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Active Round / Pairings */}
          <div className="lg:col-span-2">
            {!tournamentStarted ? (
              <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-[#141414]/20 rounded-lg p-12 text-center">
                <Users size={48} className="opacity-10 mb-4" />
                <h3 className="text-2xl font-serif italic opacity-30">Vui lòng thêm kỳ thủ và bắt đầu giải đấu</h3>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Current Round Card */}
                <AnimatePresence mode="wait">
                  <motion.section 
                    key={currentRoundNumber}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="border border-[#141414] p-8 bg-white shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]"
                  >
                    <div className="flex justify-between items-center mb-8 border-b-2 border-[#141414] pb-4">
                      <div>
                        <span className="text-[10px] uppercase font-bold bg-[#141414] text-[#E4E3E0] px-2 py-1">Vòng đấu hiện tại</span>
                        <h2 className="text-4xl font-black italic font-serif mt-2">Vòng {currentRoundNumber}</h2>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => exportRoundToWord(rounds[currentRoundNumber - 1])}
                          className="px-4 py-3 border border-[#141414] uppercase font-bold text-[10px] hover:bg-white transition-all flex items-center gap-2"
                          title="Xuất danh sách cặp đấu"
                        >
                          <FileDown size={14} /> Xuất DS
                        </button>
                        {isTournamentFinished ? (
                          <button 
                            onClick={exportResultsToWord}
                            className="px-6 py-3 bg-yellow-500 text-[#141414] border-2 border-[#141414] uppercase font-black text-sm hover:scale-105 transition-transform flex items-center gap-2"
                          >
                            <Trophy size={16} /> Xuất kết quả chung cuộc
                          </button>
                        ) : rounds[currentRoundNumber - 1]?.isCompleted ? (
                          <button 
                            onClick={nextRound}
                            className="px-6 py-3 bg-[#141414] text-[#E4E3E0] uppercase font-bold text-sm hover:scale-105 transition-transform flex items-center gap-2"
                          >
                            Vòng tiếp theo <Play size={16} />
                          </button>
                        ) : (
                          <button 
                            onClick={completeRound}
                            className="px-6 py-3 border-2 border-[#141414] uppercase font-bold text-sm hover:bg-[#141414] hover:text-[#E4E3E0] transition-all flex items-center gap-2"
                          >
                            Hoàn thành vòng <CheckCircle2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isTournamentFinished && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mb-8 p-6 bg-yellow-50 border-4 border-yellow-500 text-center"
                      >
                        <Trophy size={48} className="mx-auto text-yellow-500 mb-2" />
                        <h3 className="text-2xl font-black uppercase italic font-serif">Giải đấu đã kết thúc!</h3>
                        <p className="text-sm opacity-70 font-mono">Tổng cộng {totalRounds} vòng đấu đã hoàn thành.</p>
                      </motion.div>
                    )}

                    <div className="space-y-4">
                      {rounds[currentRoundNumber - 1]?.pairings.map((pairing, idx) => (
                        <div key={idx} className="grid grid-cols-1 md:grid-cols-7 items-center gap-4 p-4 border border-[#141414]/10 hover:border-[#141414] transition-colors bg-[#F9F9F8]">
                          <div className="md:col-span-3 flex items-center gap-4">
                            <div className="w-8 h-8 flex items-center justify-center bg-white border border-[#141414] font-bold text-xs">W</div>
                            <div className="flex-1">
                              <p className="font-bold text-lg">{pairing.white?.name}</p>
                              <p className="text-[10px] opacity-50 uppercase font-mono">Score: {pairing.white?.score}</p>
                            </div>
                          </div>
                          
                          <div className="md:col-span-1 flex flex-col items-center justify-center gap-2">
                            <span className="text-[10px] font-black opacity-20 uppercase">VS</span>
                            <div className="flex gap-1">
                              {pairing.black ? (
                                <>
                                  <button 
                                    onClick={() => updateResult(idx, '1-0')}
                                    disabled={rounds[currentRoundNumber - 1].isCompleted}
                                    className={`px-2 py-1 text-[10px] font-bold border ${pairing.result === '1-0' ? 'bg-[#141414] text-white' : 'border-[#141414] hover:bg-[#141414]/10'}`}
                                  >
                                    1-0
                                  </button>
                                  <button 
                                    onClick={() => updateResult(idx, '0.5-0.5')}
                                    disabled={rounds[currentRoundNumber - 1].isCompleted}
                                    className={`px-2 py-1 text-[10px] font-bold border ${pairing.result === '0.5-0.5' ? 'bg-[#141414] text-white' : 'border-[#141414] hover:bg-[#141414]/10'}`}
                                  >
                                    ½-½
                                  </button>
                                  <button 
                                    onClick={() => updateResult(idx, '0-1')}
                                    disabled={rounds[currentRoundNumber - 1].isCompleted}
                                    className={`px-2 py-1 text-[10px] font-bold border ${pairing.result === '0-1' ? 'bg-[#141414] text-white' : 'border-[#141414] hover:bg-[#141414]/10'}`}
                                  >
                                    0-1
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs font-bold uppercase text-green-600">BYE (+1)</span>
                              )}
                            </div>
                            {pairing.black && (
                              <button 
                                onClick={() => exportMatchToWord(pairing, currentRoundNumber, idx)}
                                className="mt-1 flex items-center gap-1 text-[8px] uppercase font-bold opacity-40 hover:opacity-100 transition-opacity"
                              >
                                <Download size={10} /> Xuất biên bản
                              </button>
                            )}
                          </div>

                          <div className="md:col-span-3 flex items-center gap-4 justify-end text-right">
                            <div className="flex-1">
                              <p className="font-bold text-lg">{pairing.black?.name || '---'}</p>
                              <p className="text-[10px] opacity-50 uppercase font-mono">Score: {pairing.black?.score || 0}</p>
                            </div>
                            <div className="w-8 h-8 flex items-center justify-center bg-[#141414] text-[#E4E3E0] font-bold text-xs">B</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.section>
                </AnimatePresence>

                {/* History */}
                <section className="border border-[#141414] p-6 bg-white/30">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2 border-b border-[#141414] pb-2 italic font-serif">
                    <FileText size={18} /> Lịch sử vòng đấu
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {rounds.map((r, i) => (
                      <div 
                        key={i} 
                        onClick={() => r.isCompleted && setCurrentRoundNumber(r.number)}
                        className={`p-3 border border-[#141414] text-center cursor-pointer transition-all ${currentRoundNumber === r.number ? 'bg-[#141414] text-white' : 'hover:bg-white'}`}
                      >
                        <p className="text-[10px] uppercase font-bold opacity-50">Vòng</p>
                        <p className="text-xl font-black">{r.number}</p>
                        <p className={`text-[8px] uppercase font-bold ${r.isCompleted ? 'text-green-500' : 'text-orange-500'}`}>
                          {r.isCompleted ? 'Xong' : 'Đang đấu'}
                        </p>
                      </div>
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
