//@version=6
indicator('Advanced Technical Analysis with RS', shorttitle='RSI+MACD+ADX+RS')

// ============================================
// RELATIVE STRENGTH INPUTS
// ============================================
source = input(title='RS Source', defval=close, group='Relative Strength')
comparativeTickerId = input.symbol('NSE:NIFTY', title='Comparative Symbol', group='Relative Strength')
length = input.int(123, minval=1, title='RS Period', group='Relative Strength')
showZeroLine = input(defval=true, title='Show Zero Line', group='Relative Strength')
showRefDateLbl = input(defval=true, title='Show Reference Label', group='Relative Strength')
toggleRSColor = input(defval=true, title='Toggle RS color on crossovers', group='Relative Strength')
showRSTrend = input.bool(defval=false, title='RS Trend', group='RS Trend', inline='RS Trend')
base = input.int(title='Range', minval=1, defval=5, group='RS Trend', inline='RS Trend')
showMA = input.bool(defval=false, title='Show MA', group='RS Mean', inline='RS Mean')
lengthRSMA = input.int(50, minval=1, title='Period', group='RS Mean', inline='RS Mean')
showMAColor = input.bool(defval=true, title='Trend Color', group='RS Mean', inline='RS Mean')
showBubbles = input.bool(defval=true, title='Price Confirmation', group='Price Confirmation', inline='Color')
lengthPriceSMA = input.int(50, minval=1, title='Period', group='Price Confirmation', inline='Color')
bullishColor = input.color(color.new(color.green, 85), title='+ve', group='Price Confirmation', inline='Color')
bearishColor = input.color(color.new(color.red, 85), title='-ve', group='Price Confirmation', inline='Color')

// ============================================
// DISPLAY OPTIONS
// ============================================
macd_scale = input.float(10.0, title="MACD Scale Multiplier", group="Display Settings", tooltip="Multiply MACD values to make them more visible")
macd_offset = input.float(50.0, title="MACD Vertical Offset", group="Display Settings", tooltip="Shift MACD away from RS")
rsi_offset = input.float(100.0, title="RSI Vertical Offset", group="Display Settings", tooltip="Shift RSI up/down")
adx_offset = input.float(200.0, title="ADX Vertical Offset", group="Display Settings", tooltip="Shift ADX up/down")

// ============================================
// OTHER INDICATORS INPUTS
// ============================================
rsi_len = input.int(14, title="RSI Length", group="RSI")
macd_fast = input.int(12, title="MACD Fast EMA", group="MACD")
macd_slow = input.int(26, title="MACD Slow EMA", group="MACD")
macd_signal = input.int(9, title="MACD Signal EMA", group="MACD")
adx_len = input.int(14, title="ADX DI Length", group="ADX")
adx_smooth = input.int(14, title="ADX Smoothing", group="ADX")

// ============================================
// RELATIVE STRENGTH CALCULATIONS
// ============================================
baseSymbol = request.security(syminfo.tickerid, timeframe.period, source)
comparativeSymbol = request.security(comparativeTickerId, timeframe.period, source)

res = (baseSymbol / baseSymbol[length] / (comparativeSymbol / comparativeSymbol[length]) - 1) * 100
resColor = toggleRSColor ? (res > 0 ? color.green : color.red) : color.blue

// Reference date label
refDay = showRefDateLbl and barstate.islast ? dayofmonth(time[length]) : na
refMonth = showRefDateLbl and barstate.islast ? month(time[length]) : na
refYear = showRefDateLbl and barstate.islast ? year(time[length]) : na
refLabelStyle = res[length] > 0 ? label.style_label_up : label.style_label_down

if showRefDateLbl and barstate.islast
    label.new(bar_index - length, 0, text='RS-' + str.tostring(length) + ' reference, ' + str.tostring(refDay) + '-' + str.tostring(refMonth) + '-' + str.tostring(refYear), color=color.blue, style=refLabelStyle, yloc=yloc.price)

// RS Trend
y0 = res - res[base]
angle0 = math.atan(y0 / base)
zeroLineColor = showRSTrend ? (angle0 > 0.0 ? color.green : color.maroon) : color.maroon
sma_res = ta.sma(res, lengthRSMA)

// Price confirmation
sma_symb = ta.sma(baseSymbol, lengthPriceSMA)
pos_div = ta.rising(sma_symb, 3) and baseSymbol >= sma_symb
neg_div = ta.falling(sma_symb, 3) and baseSymbol < sma_symb
div_started = pos_div or neg_div
div_color = div_started ? (pos_div ? bullishColor : (neg_div ? bearishColor : na)) : na

ma_rising = ta.rising(sma_res, 3)
ma_falling = ta.falling(sma_res, 3)
ma_color = showMAColor and ma_rising ? color.green : (showMAColor and ma_falling ? color.red : color.gray)

// ============================================
// MACD CALCULATIONS (scaled and offset)
// ============================================
macd_raw = ta.ema(close, macd_fast) - ta.ema(close, macd_slow)
macd_signal_raw = ta.ema(macd_raw, macd_signal)
macd_hist_raw = macd_raw - macd_signal_raw

// Scale and offset MACD to separate from RS
macd_val = (macd_raw * macd_scale) + macd_offset
macd_signal_val = (macd_signal_raw * macd_scale) + macd_offset
macd_hist = macd_val - macd_signal_val

// ============================================
// RSI CALCULATIONS (with offset)
// ============================================
rsi_val = ta.rsi(close, rsi_len) + rsi_offset

// ============================================
// ADX CALCULATIONS (with offset)
// ============================================
[plus_di, minus_di, adx] = ta.dmi(adx_len, adx_smooth)
adx_shifted = adx + adx_offset
plus_di_shifted = plus_di + adx_offset
minus_di_shifted = minus_di + adx_offset

// ============================================
// COMBINED SIGNALS
// ============================================
buy_cond = (rsi_val - rsi_offset) > 50 and macd_raw > macd_signal_raw and adx > 20 and res > 0
sell_cond = (rsi_val - rsi_offset) < 50 and macd_raw < macd_signal_raw and adx > 20 and res < 0

// ============================================
// PLOTS
// ============================================
// Relative Strength (stays at base level around 0)
plot(showZeroLine ? 0 : na, linewidth=2, color=zeroLineColor, title='Zero Line / RS Trend')
plot(res, title='RS', linewidth=3, color=resColor)
plot(showMA ? sma_res : na, color=ma_color, title='RS MA', linewidth=2)
plot(showBubbles and div_started ? res : na, "Confirmation Bubbles", div_color, 10, plot.style_circles)

// MACD (scaled and offset to sit above RS)
plot(macd_val, title="MACD", color=color.blue, linewidth=2)
plot(macd_signal_val, title="MACD Signal", color=color.orange, linewidth=2)
plot(macd_hist, title="MACD Hist", style=plot.style_columns, color=macd_hist >= 0 ? color.new(color.green, 50) : color.new(color.red, 50))
hline(macd_offset, "MACD Zero", color=color.new(color.gray, 50), linestyle=hline.style_solid, linewidth=1)

// RSI (offset higher)
plot(rsi_val, title="RSI", color=color.purple, linewidth=2)
hline(70 + rsi_offset, "RSI OB", color=color.red, linestyle=hline.style_dashed)
hline(30 + rsi_offset, "RSI OS", color=color.green, linestyle=hline.style_dashed)
hline(50 + rsi_offset, "RSI 50", color=color.gray, linestyle=hline.style_dotted)

// ADX (offset highest)
plot(adx_shifted, title="ADX", color=color.red, linewidth=2)
plot(plus_di_shifted, title="+DI", color=color.lime)
plot(minus_di_shifted, title="-DI", color=color.orange)
hline(20 + adx_offset, "ADX 20", color=color.gray, linestyle=hline.style_dashed)
hline(25 + adx_offset, "ADX 25", color=color.gray, linestyle=hline.style_dotted)

// Signal backgrounds
bgcolor(buy_cond ? color.new(color.green, 90) : na, title="Buy Signal")
bgcolor(sell_cond ? color.new(color.red, 90) : na, title="Sell Signal")
