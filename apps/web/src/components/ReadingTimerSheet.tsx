import React, { useEffect, useState } from 'react';
import { Flame, Pause, Play, RotateCcw, Save, X } from './icons';
import type { FocusRoomSummary, UserBook } from '@mariposa/shared';
import { joinFocusRoom, leaveFocusRoom, listFocusRooms } from '../lib/api';
import { UserAvatar } from './UserAvatar';
import { useSheetGesture } from '../lib/useSheetGesture';

interface ReadingTimerSheetProps {
  item: UserBook;
  initialRoomName?: string;
  onClose: () => void;
  onSaveSession: (payload: {
    userBookId: string;
    startPage: number;
    endPage: number;
    durationMinutes: number;
    note?: string;
  }) => Promise<void>;
}

const SPRINT_OPTIONS = [
  { mins: 0, label: 'Livre' },
  { mins: 15, label: '15 min' },
  { mins: 25, label: '25 min' },
  { mins: 45, label: '45 min' },
];

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ReadingTimerSheet: React.FC<ReadingTimerSheetProps> = ({
  item,
  initialRoomName,
  onClose,
  onSaveSession,
}) => {
  const [running, setRunning] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [targetMins, setTargetMins] = useState(25);
  const [endPage, setEndPage] = useState(item.currentPage);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [rooms, setRooms] = useState<FocusRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<string | null>(initialRoomName ?? null);

  const gesture = useSheetGesture({
    onClose: () => {
      if (activeRoom) leaveFocusRoom().catch(() => {});
      onClose();
    },
    expandable: true,
  });

  useEffect(() => {
    listFocusRooms()
      .then(setRooms)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialRoomName) return;
    joinFocusRoom({
      roomName: initialRoomName,
      bookTitle: item.book.title,
      userBookId: item.id,
      targetMinutes: 25,
    })
      .then(setRooms)
      .catch(() => {});
  }, [initialRoomName, item.book.title, item.id]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handleToggleRoom = async (roomName: string, defaultMins: number) => {
    if (activeRoom === roomName) {
      setActiveRoom(null);
      await leaveFocusRoom().catch(() => {});
      const refreshed = await listFocusRooms().catch(() => rooms);
      setRooms(refreshed);
      return;
    }
    const mins = targetMins > 0 ? targetMins : defaultMins;
    setActiveRoom(roomName);
    try {
      const updated = await joinFocusRoom({
        roomName,
        bookTitle: item.book.title,
        userBookId: item.id,
        targetMinutes: mins,
      });
      setRooms(updated);
    } catch {
      // mantém visual local
    }
  };

  const handleClose = () => {
    if (activeRoom) leaveFocusRoom().catch(() => {});
    onClose();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (activeRoom) await leaveFocusRoom().catch(() => {});
      const minutes = Math.max(1, Math.round(seconds / 60));
      await onSaveSession({
        userBookId: item.id,
        startPage: item.currentPage,
        endPage: Math.max(item.currentPage, Math.min(item.book.pages, endPage)),
        durationMinutes: minutes,
        note: note.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const sprintPct = targetMins > 0 ? Math.min(100, (seconds / (targetMins * 60)) * 100) : 0;
  const currentRoomObj = rooms.find((r) => r.roomName === activeRoom);

  return (
    <div className="sheet-overlay" onClick={handleClose}>
      <div
        className={`sheet-panel sheet-expandable ${gesture.expanded ? 'expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onScroll={gesture.onBodyScroll}
        style={{
          ...gesture.sheetStyle,
          background:
            'radial-gradient(circle at 50% 18%, rgba(242, 169, 59, 0.24), transparent 55%), #110E19',
          color: '#F5EFE6',
        }}
      >
        <div className="sheet-drag-zone" {...gesture.handleProps}>
          <div className="sheet-handle" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#F2A93B', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Flame size={13} /> {activeRoom ? `Abajur Coletivo · ${activeRoom}` : 'Modo Abajur'}
            </div>
            <h3 className="serif" style={{ margin: '2px 0 0', fontSize: 20 }}>
              {item.book.title}
            </h3>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#F5EFE6' }}
            onClick={handleClose}
            aria-label="Fechar cronômetro"
          >
            <X size={17} />
          </button>
        </div>

        {/* Sprint target chips */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 14 }}>
          {SPRINT_OPTIONS.map((opt) => (
            <button
              key={opt.mins}
              type="button"
              onClick={() => setTargetMins(opt.mins)}
              className={`chip ${targetMins === opt.mins ? 'active' : ''}`}
              style={{
                padding: '4px 10px',
                fontSize: 11,
                borderColor: 'rgba(255,255,255,0.14)',
                color: targetMins === opt.mins ? '#17120C' : '#B5AEC2',
                background: targetMins === opt.mins ? '#F2A93B' : 'rgba(255,255,255,0.05)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Glowing Timer Display */}
        <div style={{ textAlign: 'center', padding: '20px 0 18px' }}>
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: 164,
              height: 164,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,202,107,0.18), rgba(242,169,59,0.03) 70%)',
              border: '1px solid rgba(242,169,59,0.35)',
              boxShadow: running ? '0 0 42px rgba(242,169,59,0.28)' : 'none',
              transition: 'box-shadow 0.4s ease',
            }}
          >
            <span className="mono" style={{ fontSize: 32, fontWeight: 600, color: '#FFCA6B' }}>
              {formatTime(seconds)}
            </span>
            {targetMins > 0 && (
              <span className="mono" style={{ fontSize: 10.5, color: 'rgba(245,239,230,0.62)', marginTop: 4 }}>
                {Math.round(sprintPct)}% da meta
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRunning((r) => !r)}
              style={{ minWidth: 120 }}
            >
              {running ? <Pause size={15} /> : <Play size={15} />}
              {running ? 'Pausar' : 'Retomar'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#F5EFE6', borderColor: 'rgba(255,255,255,0.18)' }}
              onClick={() => setSeconds(0)}
              aria-label="Zerar cronômetro"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* Salas coletivas */}
        {rooms.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#B5AEC2', marginBottom: 7 }}>
              Abajur Coletivo · ler em sala
            </div>
            <div className="chip-row">
              {rooms.map((room) => {
                const selected = activeRoom === room.roomName;
                return (
                  <button
                    key={room.roomName}
                    type="button"
                    onClick={() => handleToggleRoom(room.roomName, room.targetMinutes)}
                    style={{
                      flex: '0 0 auto',
                      padding: '7px 11px',
                      borderRadius: 12,
                      border: `1px solid ${selected ? '#F2A93B' : 'rgba(255,255,255,0.14)'}`,
                      background: selected ? 'rgba(242,169,59,0.2)' : 'rgba(255,255,255,0.05)',
                      color: '#F5EFE6',
                      textAlign: 'left',
                      fontSize: 11.5,
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{room.roomName}</div>
                    <div style={{ fontSize: 10, color: '#B5AEC2' }}>
                      {room.participants.length > 0
                        ? `${room.participants.length} lendo agora`
                        : `${room.targetMinutes} min`}
                    </div>
                  </button>
                );
              })}
            </div>
            {currentRoomObj && currentRoomObj.participants.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 11.5, color: '#FFCA6B' }}>
                <div style={{ display: 'flex' }}>
                  {currentRoomObj.participants.slice(0, 4).map((p, idx) => (
                    <UserAvatar
                      key={p.userId}
                      name={p.actor.name}
                      initials={p.actor.initials}
                      avatarUrl={p.actor.avatarUrl}
                      accentColor={p.actor.accentColor}
                      size={22}
                      style={{ marginLeft: idx === 0 ? 0 : -6, border: '1.5px solid #110E19' }}
                    />
                  ))}
                </div>
                <span>
                  {currentRoomObj.participants.length === 1
                    ? 'Você acendeu a luz desta sala'
                    : `${currentRoomObj.participants.length} leitores na sala agora`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Save Progress */}
        <div
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>Parei na página</span>
            <input
              type="number"
              min={item.currentPage}
              max={item.book.pages}
              value={endPage}
              onChange={(e) => setEndPage(Number(e.target.value) || item.currentPage)}
              className="mono"
              style={{
                width: 82,
                padding: '6px 10px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(0,0,0,0.3)',
                color: '#FFCA6B',
                textAlign: 'right',
                fontSize: 14,
                fontWeight: 600,
              }}
            />
          </div>

          <input
            type="text"
            placeholder="Anotação rápida da sessão (opcional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.16)',
              background: 'rgba(0,0,0,0.28)',
              color: '#F5EFE6',
              fontSize: 12.5,
            }}
          />

          <button type="button" className="btn-primary" disabled={saving} onClick={handleSave}>
            <Save size={15} />
            {saving ? 'Salvando sessão…' : 'Encerrar e salvar no diário'}
          </button>
        </div>
      </div>
    </div>
  );
};
