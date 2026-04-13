const { createClient } = require('@supabase/supabase-js');
const config = require('../config');

const supabase = createClient(config.supabase.url, config.supabase.key);

async function getBotState() {
  const { data, error } = await supabase
    .from('bot_state')
    .select('*')
    .eq('id', 1)
    .single();
  if (error) throw error;
  return data;
}

async function updateBotState(updates) {
  const { data, error } = await supabase
    .from('bot_state')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function startBot(initialBalance) {
  return updateBotState({
    is_running: true,
    started_at: new Date().toISOString(),
    initial_balance: initialBalance,
    daily_pnl: 0,
    last_daily_reset: new Date().toISOString().split('T')[0],
  });
}

async function stopBot() {
  return updateBotState({
    is_running: false,
    stopped_at: new Date().toISOString(),
    current_position: null,
  });
}

async function updatePosition(position) {
  return updateBotState({ current_position: position });
}

async function clearPosition() {
  return updateBotState({ current_position: null });
}

async function updateDailyPnl(pnlDelta) {
  const state = await getBotState();
  return updateBotState({
    daily_pnl: (state.daily_pnl || 0) + pnlDelta,
    total_pnl: (state.total_pnl || 0) + pnlDelta,
  });
}

async function resetDailyPnlIfNeeded() {
  const state = await getBotState();
  const today = new Date().toISOString().split('T')[0];
  if (state.last_daily_reset !== today) {
    return updateBotState({ daily_pnl: 0, last_daily_reset: today });
  }
}

async function insertTrade(trade) {
  const { data, error } = await supabase
    .from('trades')
    .insert(trade)
    .select()
    .single();
  if (error) {
    console.error('[DB] Insert trade error:', error);
    return null;
  }
  return data;
}

async function updateTradeClose(tradeId, closePrice, pnl, reason) {
  if (!tradeId) return;
  const { error } = await supabase
    .from('trades')
    .update({ status: `CLOSED_${reason.toUpperCase()}`, pnl })
    .eq('id', tradeId);
  if (error) console.error('[DB] Update trade error:', error);
}

async function insertSignal(signal) {
  const { data, error } = await supabase
    .from('signals')
    .insert(signal)
    .select()
    .single();
  if (error) {
    console.error('[DB] Insert signal error:', error);
    return null;
  }
  return data;
}

async function getRecentTrades(limit = 20) {
  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return data;
}

async function getRecentSignals(limit = 10) {
  const { data, error } = await supabase
    .from('signals')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return data;
}

module.exports = {
  getBotState,
  updateBotState,
  startBot,
  stopBot,
  updatePosition,
  clearPosition,
  updateDailyPnl,
  resetDailyPnlIfNeeded,
  insertTrade,
  updateTradeClose,
  insertSignal,
  getRecentTrades,
  getRecentSignals,
};
