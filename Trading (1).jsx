import { useState, useEffect, useRef, useCallback } from "react";
import { ComposedChart, AreaChart, BarChart, Bar, Line, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid, Cell } from "recharts";

// COLORS
var G="#00ff9d",R="#ff2d55",B="#0088ff",AM="#ffaa00";
var CY="#00e5ff",LM="#aaff00",PU="#c44dff";
var S1="#07070f",S2="#0b0b18",S3="#0f0f1f";
var BD="#151530",BDL="#1e1e42";
var TX="#ccd6ff",MT="#4a5280",DM="#1e2045";

function pc(v){return v==null?TX:v>=0?G:R;}
function sc(s){return s==="BUY"?G:s==="SELL"?R:AM;}
function qc(q){return{A:G,B:CY,C:AM,D:R}[q]||MT;}
function fd(n,d){return n==null?"--":Number(n).toLocaleString("en-US",{maximumFractionDigits:d==null?2:d});}
function fp(n){return n==null?"--":(n>=0?"+":"")+n.toFixed(2)+"%";}
function fb(n){
  if(n==null)return"--";
  var a=Math.abs(n);
  if(a>=1e12)return"$"+(n/1e12).toFixed(2)+"T";
  if(a>=1e9)return"$"+(n/1e9).toFixed(2)+"B";
  if(a>=1e6)return"$"+(n/1e6).toFixed(2)+"M";
  return"$"+fd(n);
}
function fpr(p){return p==null?"--":p>=1?"$"+fd(p):"$"+p.toFixed(6);}
function ts2lbl(ts,interval){
  var dt=new Date(ts);
  if(interval==="1d")return(dt.getMonth()+1)+"/"+dt.getDate();
  if(interval==="1h"||interval==="4h")return(dt.getMonth()+1)+"/"+dt.getDate()+" "+dt.getHours()+"h";
  return dt.getHours()+":"+String(dt.getMinutes()).padStart(2,"0");
}

// COINS
var COINS=[
  {id:"bitcoin",    sym:"BTC", name:"Bitcoin",  col:"#f7931a",bsym:"BTCUSDT"},
  {id:"ethereum",   sym:"ETH", name:"Ethereum", col:"#627eea",bsym:"ETHUSDT"},
  {id:"binancecoin",sym:"BNB", name:"BNB",      col:"#f3ba2f",bsym:"BNBUSDT"},
  {id:"solana",     sym:"SOL", name:"Solana",   col:"#9945ff",bsym:"SOLUSDT"},
  {id:"ripple",     sym:"XRP", name:"XRP",       col:"#00aae4",bsym:"XRPUSDT"},
  {id:"cardano",    sym:"ADA", name:"Cardano",  col:"#3cc8c8",bsym:"ADAUSDT"},
  {id:"avalanche-2",sym:"AVAX",name:"Avalanche",col:"#e84142",bsym:"AVAXUSDT"},
  {id:"chainlink",  sym:"LINK",name:"Chainlink",col:"#2a5ada",bsym:"LINKUSDT"},
  {id:"dogecoin",   sym:"DOGE",name:"Dogecoin", col:"#c2a633",bsym:"DOGEUSDT"},
  {id:"polkadot",   sym:"DOT", name:"Polkadot", col:"#e6007a",bsym:"DOTUSDT"},
];

// EXTENDED TIMEFRAMES -- Tier 2: adds 1m, 5m, 15m intraday
var TF=[
  {id:"1m", label:"1M",  interval:"1m",  limit:120, desc:"2 hours",   intraday:true},
  {id:"5m", label:"5M",  interval:"5m",  limit:144, desc:"12 hours",  intraday:true},
  {id:"15m",label:"15M", interval:"15m", limit:192, desc:"2 days",    intraday:true},
  {id:"1h", label:"1H",  interval:"1h",  limit:168, desc:"7 days",    intraday:false},
  {id:"4h", label:"4H",  interval:"4h",  limit:180, desc:"30 days",   intraday:false},
  {id:"1d", label:"1D",  interval:"1d",  limit:90,  desc:"90 days",   intraday:false},
];

// FOREX PAIRS
var FOREX=[
  {id:"EUR_USD",sym:"EUR/USD",name:"Euro / US Dollar",     col:"#3399ff",tdSym:"EUR/USD",   cat:"major"},
  {id:"GBP_USD",sym:"GBP/USD",name:"British Pound / USD",  col:"#cc4444",tdSym:"GBP/USD",   cat:"major"},
  {id:"USD_JPY",sym:"USD/JPY",name:"US Dollar / Yen",       col:"#ff6633",tdSym:"USD/JPY",   cat:"major"},
  {id:"USD_INR",sym:"USD/INR",name:"US Dollar / Indian Rupee",col:"#ff9900",tdSym:"USD/INR",cat:"india"},
  {id:"EUR_INR",sym:"EUR/INR",name:"Euro / Indian Rupee",  col:"#6699ff",tdSym:"EUR/INR",   cat:"india"},
  {id:"AUD_USD",sym:"AUD/USD",name:"Australian Dollar / USD",col:"#00cc88",tdSym:"AUD/USD", cat:"major"},
  {id:"USD_CAD",sym:"USD/CAD",name:"US Dollar / Canadian", col:"#cc2222",tdSym:"USD/CAD",   cat:"major"},
  {id:"USD_CHF",sym:"USD/CHF",name:"US Dollar / Swiss Franc",col:"#ff3333",tdSym:"USD/CHF", cat:"major"},
  {id:"NZD_USD",sym:"NZD/USD",name:"New Zealand Dollar / USD",col:"#00aacc",tdSym:"NZD/USD",cat:"major"},
  {id:"EUR_GBP",sym:"EUR/GBP",name:"Euro / British Pound", col:"#9955ff",tdSym:"EUR/GBP",   cat:"cross"},
  {id:"XAU_USD",sym:"XAU/USD",name:"Gold / US Dollar",     col:"#ffcc00",tdSym:"XAU/USD",   cat:"commodity"},
  {id:"XAG_USD",sym:"XAG/USD",name:"Silver / US Dollar",   col:"#cccccc",tdSym:"XAG/USD",   cat:"commodity"},
];

// US STOCKS
var STOCKS=[
  {id:"AAPL", sym:"AAPL", name:"Apple Inc",            col:"#a2aaad",tdSym:"AAPL",  sector:"Tech"},
  {id:"MSFT", sym:"MSFT", name:"Microsoft Corp",        col:"#00a4ef",tdSym:"MSFT",  sector:"Tech"},
  {id:"NVDA", sym:"NVDA", name:"NVIDIA Corp",           col:"#76b900",tdSym:"NVDA",  sector:"Tech"},
  {id:"GOOGL",sym:"GOOGL",name:"Alphabet Inc",          col:"#4285f4",tdSym:"GOOGL", sector:"Tech"},
  {id:"AMZN", sym:"AMZN", name:"Amazon.com",            col:"#ff9900",tdSym:"AMZN",  sector:"Tech"},
  {id:"META", sym:"META", name:"Meta Platforms",        col:"#0082fb",tdSym:"META",  sector:"Tech"},
  {id:"TSLA", sym:"TSLA", name:"Tesla Inc",             col:"#cc0000",tdSym:"TSLA",  sector:"Auto"},
  {id:"JPM",  sym:"JPM",  name:"JPMorgan Chase",        col:"#005eb8",tdSym:"JPM",   sector:"Finance"},
  {id:"JNJ",  sym:"JNJ",  name:"Johnson & Johnson",     col:"#cc0000",tdSym:"JNJ",   sector:"Healthcare"},
  {id:"V",    sym:"V",    name:"Visa Inc",              col:"#1a1f71",tdSym:"V",     sector:"Finance"},
  {id:"WMT",  sym:"WMT",  name:"Walmart Inc",           col:"#0071ce",tdSym:"WMT",   sector:"Retail"},
  {id:"XOM",  sym:"XOM",  name:"Exxon Mobil",           col:"#cc0000",tdSym:"XOM",   sector:"Energy"},
  {id:"SPY",  sym:"SPY",  name:"S&P 500 ETF",           col:"#ff6600",tdSym:"SPY",   sector:"ETF"},
  {id:"QQQ",  sym:"QQQ",  name:"Nasdaq 100 ETF",        col:"#0099ff",tdSym:"QQQ",   sector:"ETF"},
  {id:"GLD",  sym:"GLD",  name:"Gold ETF",              col:"#ffcc00",tdSym:"GLD",   sector:"ETF"},
];

// MOCK prices for fallback
var FOREX_MOCK={EUR_USD:1.0842,GBP_USD:1.2631,USD_JPY:149.82,USD_INR:83.94,EUR_INR:90.98,AUD_USD:0.6524,USD_CAD:1.3687,USD_CHF:0.9012,NZD_USD:0.5978,EUR_GBP:0.8584,XAU_USD:2338.50,XAG_USD:29.84};
var FOREX_CHG={EUR_USD:0.12,GBP_USD:-0.08,USD_JPY:0.21,USD_INR:0.04,EUR_INR:0.15,AUD_USD:-0.18,USD_CAD:0.09,USD_CHF:0.06,NZD_USD:-0.22,EUR_GBP:-0.05,XAU_USD:0.54,XAG_USD:1.22};
var STOCKS_MOCK={AAPL:189.30,MSFT:415.80,NVDA:875.40,GOOGL:177.20,AMZN:185.60,META:527.30,TSLA:175.40,JPM:202.10,JNJ:147.50,V:278.90,WMT:68.40,XOM:118.70,SPY:527.80,QQQ:449.20,GLD:218.40};
var STOCKS_CHG={AAPL:0.48,MSFT:-0.32,NVDA:2.14,GOOGL:0.85,AMZN:1.02,META:-0.44,TSLA:-1.28,JPM:0.62,JNJ:-0.18,V:0.33,WMT:0.74,XOM:0.91,SPY:0.58,QQQ:0.81,GLD:0.39};

// Twelve Data API -- free tier 800 req/day
// Replace "demo" with your free API key from twelvedata.com
var 988cdc675f844385b009c1bc02dbb538="demo";

function getTdInterval(tfId){
  if(tfId==="1m")return"1min";
  if(tfId==="5m")return"5min";
  if(tfId==="15m")return"15min";
  if(tfId==="1h")return"1h";
  if(tfId==="4h")return"4h";
  return"1day";
}

async function fetchTwelveData(tdSym,tf){
  var interval=getTdInterval(tf.id);
  var url="https://api.twelvedata.com/time_series?symbol="+tdSym+"&interval="+interval+"&outputsize="+tf.limit+"&apikey="+988cdc675f844385b009c1bc02dbb538;
  var data=await apiFetch(url,5*60000);
  if(!data||data.status==="error"||!data.values||data.values.length<5)throw new Error(data&&data.message?data.message:"TD error");
  return data.values.slice().reverse().map(function(v){
    var ts=new Date(v.datetime).getTime()||Date.now();
    return{ts:ts,d:ts2lbl(ts,tf.interval),open:parseFloat(v.open),high:parseFloat(v.high),low:parseFloat(v.low),close:parseFloat(v.close),vol:parseFloat(v.volume)||0};
  });
}

function getMockTdCandles(assetId,tf,priceMap,chgMap){
  var base=priceMap[assetId]||100,n=tf.limit;
  var msBar=tf.id==="1m"?60000:tf.id==="5m"?300000:tf.id==="15m"?900000:tf.id==="1h"?3600000:tf.id==="4h"?14400000:86400000;
  var drift=(chgMap[assetId]||0)/100/n;
  var p=base*(1-(chgMap[assetId]||0)/100*0.4),out=[];
  for(var i=0;i<n;i++){
    var open=p;
    p=open*(1+drift+(Math.random()-0.49)*0.006);
    var close=p,high=Math.max(open,close)*(1+Math.random()*0.003),low=Math.min(open,close)*(1-Math.random()*0.003);
    var ts=Date.now()-(n-i)*msBar;
    out.push({ts:ts,d:ts2lbl(ts,tf.interval),open:open,high:high,low:low,close:close,vol:base*50000*(0.5+Math.random())});
  }
  return out;
}

// Unified fetch: crypto=Binance, forex/stocks=TwelveData
async function fetchCandles(asset,tf,market){
  if(market==="crypto") return fetchBinance(asset.id,tf);
  try{return await fetchTwelveData(asset.tdSym,tf);}
  catch(_){
    if(market==="forex") return getMockTdCandles(asset.id,tf,FOREX_MOCK,FOREX_CHG);
    return getMockTdCandles(asset.id,tf,STOCKS_MOCK,STOCKS_CHG);
  }
}

// Live quote via TwelveData
async function fetchTdQuote(tdSym){
  try{
    var url="https://api.twelvedata.com/quote?symbol="+tdSym+"&apikey="+988cdc675f844385b009c1bc02dbb538;
    var d=await apiFetch(url,60000);
    if(d&&d.close) return{price:parseFloat(d.close),change:parseFloat(d.percent_change)||0,high:parseFloat(d.high),low:parseFloat(d.low),volume:parseFloat(d.volume)||0,name:d.name||tdSym};
  }catch(_){}
  return null;
}

// =====================================================================
// EXPANDED ASSET UNIVERSE
// =====================================================================

// INDIAN INDICES & STOCKS
var INDIA_ASSETS=[
  // Indices
  {id:"NIFTY",   sym:"NIFTY 50",  name:"Nifty 50 Index",         col:"#ff6600",tdSym:"NIFTY",   cat:"index",   exchange:"NSE"},
  {id:"BANKNIFTY",sym:"BANK NIFTY",name:"Bank Nifty Index",       col:"#0066ff",tdSym:"BANKNIFTY",cat:"index",  exchange:"NSE"},
  {id:"SENSEX",  sym:"SENSEX",    name:"BSE Sensex",              col:"#cc2200",tdSym:"BSE:SENSEX",cat:"index",  exchange:"BSE"},
  {id:"FINNIFTY",sym:"FIN NIFTY", name:"Nifty Financial Services",col:"#9933ff",tdSym:"FINNIFTY",cat:"index",   exchange:"NSE"},
  // Large Cap Stocks
  {id:"RELIANCE",sym:"RELIANCE",  name:"Reliance Industries",     col:"#003087",tdSym:"BSE:RELIANCE",cat:"energy",  exchange:"NSE"},
  {id:"TCS",     sym:"TCS",       name:"Tata Consultancy Svc",    col:"#0044aa",tdSym:"BSE:TCS",    cat:"tech",    exchange:"NSE"},
  {id:"HDFCBANK",sym:"HDFC BANK", name:"HDFC Bank",               col:"#003366",tdSym:"BSE:HDFCBANK",cat:"bank",  exchange:"NSE"},
  {id:"INFY",    sym:"INFY",      name:"Infosys Ltd",             col:"#007cc2",tdSym:"BSE:INFY",   cat:"tech",    exchange:"NSE"},
  {id:"ICICIBANK",sym:"ICICI",    name:"ICICI Bank",              col:"#f47920",tdSym:"BSE:ICICIBANK",cat:"bank", exchange:"NSE"},
  {id:"HINDUNILVR",sym:"HUL",     name:"Hindustan Unilever",      col:"#009edd",tdSym:"BSE:HINDUNILVR",cat:"fmcg",exchange:"NSE"},
  {id:"ITC",     sym:"ITC",       name:"ITC Limited",             col:"#7d2b4a",tdSym:"BSE:ITC",    cat:"fmcg",    exchange:"NSE"},
  {id:"BAJFINANCE",sym:"BAJFIN",  name:"Bajaj Finance",           col:"#003399",tdSym:"BSE:BAJFINANCE",cat:"nbfc",exchange:"NSE"},
  {id:"WIPRO",   sym:"WIPRO",     name:"Wipro Limited",           col:"#6a1c7a",tdSym:"BSE:WIPRO",  cat:"tech",    exchange:"NSE"},
  {id:"HCLTECH", sym:"HCLTECH",   name:"HCL Technologies",        col:"#009fdf",tdSym:"BSE:HCLTECH",cat:"tech",   exchange:"NSE"},
  {id:"TATAMOTORS",sym:"TATAMOTORS",name:"Tata Motors",           col:"#00539c",tdSym:"BSE:TATAMOTORS",cat:"auto",exchange:"NSE"},
  {id:"AXISBANK",sym:"AXISBANK",  name:"Axis Bank",               col:"#97144d",tdSym:"BSE:AXISBANK",cat:"bank",  exchange:"NSE"},
  {id:"SBIN",    sym:"SBI",       name:"State Bank of India",     col:"#2d4594",tdSym:"BSE:SBIN",   cat:"bank",    exchange:"NSE"},
  {id:"SUNPHARMA",sym:"SUNPHARMA",name:"Sun Pharmaceutical",      col:"#e26816",tdSym:"BSE:SUNPHARMA",cat:"pharma",exchange:"NSE"},
  {id:"MARUTI",  sym:"MARUTI",    name:"Maruti Suzuki",           col:"#d32011",tdSym:"BSE:MARUTI", cat:"auto",    exchange:"NSE"},
  {id:"ONGC",    sym:"ONGC",      name:"Oil and Natural Gas Corp",col:"#1a6600",tdSym:"BSE:ONGC",   cat:"energy",  exchange:"NSE"},
];

// GLOBAL COMMODITIES
var COMMODITIES=[
  {id:"XAU_USD",  sym:"GOLD",      name:"Gold",                   col:"#ffd700",tdSym:"XAU/USD",   cat:"precious"},
  {id:"XAG_USD",  sym:"SILVER",    name:"Silver",                 col:"#c0c0c0",tdSym:"XAG/USD",   cat:"precious"},
  {id:"WTI_OIL",  sym:"CRUDE OIL", name:"WTI Crude Oil",          col:"#8b4513",tdSym:"WTI/USD",   cat:"energy"},
  {id:"BRENT_OIL",sym:"BRENT",     name:"Brent Crude Oil",        col:"#a0522d",tdSym:"UKOIL/USD", cat:"energy"},
  {id:"NAT_GAS",  sym:"NAT GAS",   name:"Natural Gas",            col:"#4169e1",tdSym:"XNGUSD",    cat:"energy"},
  {id:"COPPER",   sym:"COPPER",    name:"Copper",                 col:"#b87333",tdSym:"XCUUSD",    cat:"industrial"},
  {id:"PLATINUM", sym:"PLATINUM",  name:"Platinum",               col:"#e5e4e2",tdSym:"XPT/USD",   cat:"precious"},
  {id:"COTTON",   sym:"COTTON",    name:"Cotton",                 col:"#f5f5dc",tdSym:"COTTON",     cat:"agri"},
  {id:"WHEAT",    sym:"WHEAT",     name:"Wheat",                  col:"#daa520",tdSym:"WHEAT",      cat:"agri"},
  {id:"CORN",     sym:"CORN",      name:"Corn",                   col:"#ffcc00",tdSym:"CORN",       cat:"agri"},
];

// EXPANDED US STOCKS (50 major tickers)
var US_STOCKS=[
  // Magnificent 7
  {id:"AAPL",sym:"AAPL",name:"Apple Inc",            col:"#a2aaad",sector:"Tech",     tdSym:"AAPL"},
  {id:"MSFT",sym:"MSFT",name:"Microsoft Corp",        col:"#00a4ef",sector:"Tech",     tdSym:"MSFT"},
  {id:"NVDA",sym:"NVDA",name:"NVIDIA Corp",           col:"#76b900",sector:"Tech",     tdSym:"NVDA"},
  {id:"GOOGL",sym:"GOOGL",name:"Alphabet Inc",        col:"#4285f4",sector:"Tech",     tdSym:"GOOGL"},
  {id:"AMZN",sym:"AMZN",name:"Amazon.com",            col:"#ff9900",sector:"Tech",     tdSym:"AMZN"},
  {id:"META",sym:"META",name:"Meta Platforms",        col:"#0082fb",sector:"Tech",     tdSym:"META"},
  {id:"TSLA",sym:"TSLA",name:"Tesla Inc",             col:"#cc0000",sector:"Auto",     tdSym:"TSLA"},
  // Semiconductors
  {id:"AMD",sym:"AMD",name:"Advanced Micro Devices",  col:"#ed1c24",sector:"Tech",     tdSym:"AMD"},
  {id:"INTC",sym:"INTC",name:"Intel Corp",            col:"#0068b5",sector:"Tech",     tdSym:"INTC"},
  {id:"TSM",sym:"TSM",name:"Taiwan Semiconductor",    col:"#c8242e",sector:"Tech",     tdSym:"TSM"},
  {id:"QCOM",sym:"QCOM",name:"Qualcomm",              col:"#3253dc",sector:"Tech",     tdSym:"QCOM"},
  // Finance
  {id:"JPM",sym:"JPM",name:"JPMorgan Chase",          col:"#005eb8",sector:"Finance",  tdSym:"JPM"},
  {id:"V",sym:"V",name:"Visa Inc",                    col:"#1a1f71",sector:"Finance",  tdSym:"V"},
  {id:"MA",sym:"MA",name:"Mastercard",                col:"#eb001b",sector:"Finance",  tdSym:"MA"},
  {id:"BAC",sym:"BAC",name:"Bank of America",         col:"#012169",sector:"Finance",  tdSym:"BAC"},
  {id:"GS",sym:"GS",name:"Goldman Sachs",             col:"#7399c6",sector:"Finance",  tdSym:"GS"},
  {id:"BRK_B",sym:"BRK.B",name:"Berkshire Hathaway", col:"#4e3629",sector:"Finance",  tdSym:"BRK.B"},
  // Healthcare
  {id:"JNJ",sym:"JNJ",name:"Johnson and Johnson",     col:"#cc0000",sector:"Healthcare",tdSym:"JNJ"},
  {id:"UNH",sym:"UNH",name:"UnitedHealth Group",      col:"#286db2",sector:"Healthcare",tdSym:"UNH"},
  {id:"PFE",sym:"PFE",name:"Pfizer Inc",              col:"#0064b4",sector:"Healthcare",tdSym:"PFE"},
  {id:"MRNA",sym:"MRNA",name:"Moderna Inc",           col:"#ee3123",sector:"Healthcare",tdSym:"MRNA"},
  // Consumer
  {id:"WMT",sym:"WMT",name:"Walmart Inc",             col:"#0071ce",sector:"Retail",   tdSym:"WMT"},
  {id:"COST",sym:"COST",name:"Costco Wholesale",      col:"#005daa",sector:"Retail",   tdSym:"COST"},
  {id:"MCD",sym:"MCD",name:"McDonald's Corp",         col:"#ffbc0d",sector:"Consumer", tdSym:"MCD"},
  {id:"NKE",sym:"NKE",name:"Nike Inc",                col:"#f47920",sector:"Consumer", tdSym:"NKE"},
  {id:"DIS",sym:"DIS",name:"Walt Disney Co",          col:"#006e99",sector:"Media",    tdSym:"DIS"},
  {id:"NFLX",sym:"NFLX",name:"Netflix Inc",           col:"#e50914",sector:"Media",    tdSym:"NFLX"},
  // Energy
  {id:"XOM",sym:"XOM",name:"Exxon Mobil",             col:"#cc0000",sector:"Energy",   tdSym:"XOM"},
  {id:"CVX",sym:"CVX",name:"Chevron Corp",            col:"#0060a9",sector:"Energy",   tdSym:"CVX"},
  // Industrial
  {id:"BA",sym:"BA",name:"Boeing Co",                 col:"#1f3f73",sector:"Industrial",tdSym:"BA"},
  {id:"CAT",sym:"CAT",name:"Caterpillar Inc",         col:"#ffcc00",sector:"Industrial",tdSym:"CAT"},
  {id:"GE",sym:"GE",name:"General Electric",          col:"#004b87",sector:"Industrial",tdSym:"GE"},
  // ETFs & Indices
  {id:"SPY",sym:"SPY",name:"S&P 500 ETF",             col:"#ff6600",sector:"ETF",      tdSym:"SPY"},
  {id:"QQQ",sym:"QQQ",name:"Nasdaq 100 ETF",          col:"#0099ff",sector:"ETF",      tdSym:"QQQ"},
  {id:"GLD",sym:"GLD",name:"Gold ETF",                col:"#ffcc00",sector:"ETF",      tdSym:"GLD"},
  {id:"VIX",sym:"VIX",name:"Volatility Index",        col:"#cc00cc",sector:"Index",    tdSym:"VIX"},
  {id:"IWM",sym:"IWM",name:"Russell 2000 ETF",        col:"#33cc33",sector:"ETF",      tdSym:"IWM"},
  {id:"TLT",sym:"TLT",name:"20yr Treasury ETF",       col:"#3399ff",sector:"Bond ETF", tdSym:"TLT"},
];

// MOCK prices
var INDIA_MOCK={NIFTY:22480,BANKNIFTY:48350,SENSEX:74100,FINNIFTY:21200,RELIANCE:2890,TCS:3960,HDFCBANK:1620,INFY:1780,ICICIBANK:1245,HINDUNILVR:2340,ITC:428,BAJFINANCE:7120,WIPRO:520,HCLTECH:1580,TATAMOTORS:980,AXISBANK:1180,SBIN:820,SUNPHARMA:1680,MARUTI:12400,ONGC:285};
var INDIA_CHG={NIFTY:0.42,BANKNIFTY:-0.18,SENSEX:0.38,FINNIFTY:0.21,RELIANCE:0.85,TCS:-0.32,HDFCBANK:1.12,INFY:0.64,ICICIBANK:1.35,HINDUNILVR:-0.28,ITC:0.91,BAJFINANCE:2.14,WIPRO:0.55,HCLTECH:0.78,TATAMOTORS:-1.24,AXISBANK:1.45,SBIN:0.92,SUNPHARMA:0.48,MARUTI:-0.62,ONGC:1.18};
var COMMODITY_MOCK={XAU_USD:2338.50,XAG_USD:29.84,WTI_OIL:78.40,BRENT_OIL:82.80,NAT_GAS:2.18,COPPER:4.52,PLATINUM:982,COTTON:78.4,WHEAT:580,CORN:440};
var COMMODITY_CHG={XAU_USD:0.54,XAG_USD:1.22,WTI_OIL:-0.82,BRENT_OIL:-0.68,NAT_GAS:-1.44,COPPER:0.35,PLATINUM:0.28,COTTON:-0.48,WHEAT:0.92,CORN:-0.38};
var US_MOCK={AAPL:189.30,MSFT:415.80,NVDA:875.40,GOOGL:177.20,AMZN:185.60,META:527.30,TSLA:175.40,AMD:168.50,INTC:42.80,TSM:145.60,QCOM:182.40,JPM:202.10,V:278.90,MA:468.20,BAC:38.50,GS:489.30,BRK_B:398.20,JNJ:147.50,UNH:525.80,PFE:27.40,MRNA:148.20,WMT:68.40,COST:745.20,MCD:280.50,NKE:95.40,DIS:113.80,NFLX:628.40,XOM:118.70,CVX:158.30,BA:182.40,CAT:356.80,GE:165.20,SPY:527.80,QQQ:449.20,GLD:218.40,VIX:14.82,IWM:208.40,TLT:93.20};
var US_CHG={AAPL:0.48,MSFT:-0.32,NVDA:2.14,GOOGL:0.85,AMZN:1.02,META:-0.44,TSLA:-1.28,AMD:1.85,INTC:-0.62,TSM:0.94,QCOM:0.48,JPM:0.62,V:0.33,MA:0.55,BAC:-0.28,GS:0.72,BRK_B:0.18,JNJ:-0.18,UNH:0.42,PFE:-0.85,MRNA:-1.24,WMT:0.74,COST:0.38,MCD:0.22,NKE:-0.58,DIS:-0.34,NFLX:1.82,XOM:0.91,CVX:0.58,BA:-1.44,CAT:0.82,GE:1.24,SPY:0.58,QQQ:0.81,GLD:0.39,VIX:-2.14,IWM:0.44,TLT:-0.38};

// OPTIONS GREEKS ENGINE
function calcOptionPrice(S, K, T, r, sigma, type) {
  // Black-Scholes
  if(T<=0) return type==="call"?Math.max(0,S-K):Math.max(0,K-S);
  var d1=(Math.log(S/K)+(r+0.5*sigma*sigma)*T)/(sigma*Math.sqrt(T));
  var d2=d1-sigma*Math.sqrt(T);
  function cdf(x){
    var t2=1/(1+0.2316419*Math.abs(x));
    var y=t2*(0.319381530+t2*(-0.356563782+t2*(1.781477937+t2*(-1.821255978+t2*1.330274429))));
    var n=1-0.3989422803*Math.exp(-0.5*x*x)*y;
    return x>=0?n:1-n;
  }
  var price;
  if(type==="call") price=S*cdf(d1)-K*Math.exp(-r*T)*cdf(d2);
  else price=K*Math.exp(-r*T)*cdf(-d2)-S*cdf(-d1);
  return Math.max(0,price);
}
function calcGreeks(S, K, T, r, sigma, type) {
  if(T<=0) return{delta:type==="call"?1:0,gamma:0,theta:0,vega:0,rho:0,iv:sigma};
  var sq=Math.sqrt(T);
  var d1=(Math.log(S/K)+(r+0.5*sigma*sigma)*T)/(sigma*sq);
  var d2=d1-sigma*sq;
  function cdf(x){var t2=1/(1+0.2316419*Math.abs(x));var y=t2*(0.319381530+t2*(-0.356563782+t2*(1.781477937+t2*(-1.821255978+t2*1.330274429))));var n=1-0.3989422803*Math.exp(-0.5*x*x)*y;return x>=0?n:1-n;}
  function pdf(x){return Math.exp(-0.5*x*x)/Math.sqrt(2*Math.PI);}
  var delta=type==="call"?cdf(d1):cdf(d1)-1;
  var gamma=pdf(d1)/(S*sigma*sq);
  var theta=type==="call"?(-S*pdf(d1)*sigma/(2*sq)-r*K*Math.exp(-r*T)*cdf(d2))/365:((-S*pdf(d1)*sigma/(2*sq)+r*K*Math.exp(-r*T)*cdf(-d2))/365);
  var vega=S*pdf(d1)*sq/100;
  var rho=type==="call"?K*T*Math.exp(-r*T)*cdf(d2)/100:-K*T*Math.exp(-r*T)*cdf(-d2)/100;
  return{delta:delta,gamma:gamma,theta:theta,vega:vega,rho:rho,iv:sigma};
}
function buildOptionsChain(spotPrice, daysToExpiry, baseIV) {
  var T=daysToExpiry/365, r=0.065; // 6.5% risk-free (India repo rate)
  var strikes=[];
  var step=spotPrice<100?1:spotPrice<1000?10:spotPrice<10000?50:100;
  var strikesAround=10;
  for(var i=-strikesAround;i<=strikesAround;i++){
    var K=Math.round(spotPrice/step)*step+i*step;
    if(K<=0)continue;
    var moneyness=spotPrice/K;
    var iv=baseIV*(1+(Math.abs(1-moneyness)*0.15)); // vol smile
    var callPrice=calcOptionPrice(spotPrice,K,T,r,iv,"call");
    var putPrice=calcOptionPrice(spotPrice,K,T,r,iv,"put");
    var callG=calcGreeks(spotPrice,K,T,r,iv,"call");
    var putG=calcGreeks(spotPrice,K,T,r,iv,"put");
    var atm=Math.abs(spotPrice-K)<step/2;
    strikes.push({
      strike:K, atm:atm,
      call:{price:callPrice,delta:callG.delta,gamma:callG.gamma,theta:callG.theta,vega:callG.vega,iv:iv,oi:Math.floor(Math.random()*50000+1000),vol:Math.floor(Math.random()*5000+100)},
      put:{price:putPrice,delta:putG.delta,gamma:putG.gamma,theta:putG.theta,vega:putG.vega,iv:iv,oi:Math.floor(Math.random()*50000+1000),vol:Math.floor(Math.random()*5000+100)},
    });
  }
  return strikes;
}

// CRISIS PREDICTOR -- macro risk scoring
function calcCrisisScore(indicators) {
  // Each indicator scored 0-100 risk
  var scores={};
  var w={yieldCurveInversion:20,creditSpread:15,vixLevel:15,usdStrength:10,commodityStress:10,btcDominance:8,fxVolatility:10,sentimentExtreme:12};
  var total=0,weighted=0;
  Object.keys(w).forEach(function(k){
    var s=indicators[k]||50;
    scores[k]=s;
    weighted+=s*w[k];
    total+=w[k];
  });
  var overall=weighted/total;
  var level=overall<30?"LOW":overall<50?"MODERATE":overall<70?"ELEVATED":overall<85?"HIGH":"CRITICAL";
  var col=overall<30?"#00ff9d":overall<50?"#aaff00":overall<70?"#ffaa00":overall<85?"#ff6600":"#ff2d55";
  return{score:Math.round(overall),level:level,col:col,scores:scores};
}

// GTT ORDER (Good Till Triggered) -- Zerodha feature
function createGTT(coinId, sym, type, triggerPrice, qty, limitPrice) {
  return{id:Date.now(),coinId:coinId,sym:sym,type:type,triggerPrice:triggerPrice,qty:qty,limitPrice:limitPrice,status:"ACTIVE",created:Date.now()};
}

// BASKET ORDER -- Zerodha feature  
function createBasket(name, orders) {
  return{id:Date.now(),name:name,orders:orders,status:"DRAFT",created:Date.now()};
}

// MARGIN CALCULATOR
function calcMargin(price, qty, leverage, marginPct) {
  var notional=price*qty;
  var margin=notional/leverage;
  var required=notional*marginPct;
  return{notional:notional,margin:Math.max(margin,required),leverage:leverage,exposure:notional};
}

// P&L CALCULATOR
function calcPnL(entry, exit, qty, lotSize, direction) {
  var lots=qty;
  var pnlPerLot=(exit-entry)*lotSize*(direction==="LONG"?1:-1);
  return{pnl:pnlPerLot*lots,pnlPct:((exit-entry)/entry*100*(direction==="LONG"?1:-1)),perLot:pnlPerLot};
}

// MOCK DATA
var MPRICE={bitcoin:84200,ethereum:1580,binancecoin:595,solana:131,ripple:2.18,cardano:0.62,"avalanche-2":19.8,chainlink:12.4,dogecoin:0.157,polkadot:3.9};
var MCHG={bitcoin:1.8,ethereum:-0.9,binancecoin:0.6,solana:3.2,ripple:-1.4,cardano:2.1,"avalanche-2":-2.8,chainlink:1.1,dogecoin:4.5,polkadot:-0.7};
var MCAP={bitcoin:1.67e12,ethereum:1.9e11,binancecoin:8.6e10,solana:6.8e10,ripple:1.28e11,cardano:2.2e10,"avalanche-2":8.1e9,chainlink:7.3e9,dogecoin:2.3e10,polkadot:6.1e9};

function getMockCoins(){
  return COINS.map(function(c){
    var p=MPRICE[c.id]||1,ch=MCHG[c.id]||0,mc=MCAP[c.id]||1e9;
    return{id:c.id,symbol:c.sym,name:c.name,current_price:p,price_change_percentage_24h:ch,price_change_percentage_7d_in_currency:ch*2.3,market_cap:mc,total_volume:mc*0.04,high_24h:p*1.015,low_24h:p*0.985,ath:p*3.2,ath_change_percentage:-68};
  });
}
function getMockCandles(coinId,tf){
  var base=MPRICE[coinId]||1000,n=tf.limit;
  var msBar=tf.id==="1m"?60000:tf.id==="5m"?300000:tf.id==="15m"?900000:tf.id==="1h"?3600000:tf.id==="4h"?14400000:86400000;
  var p=base*0.88,out=[];
  for(var i=0;i<n;i++){
    var open=p;
    p=open*(1+(Math.random()-0.485)*0.018);
    var close=p,high=Math.max(open,close)*(1+Math.random()*0.008),low=Math.min(open,close)*(1-Math.random()*0.008);
    var ts=Date.now()-(n-i)*msBar;
    out.push({ts:ts,d:ts2lbl(ts,tf.interval),open:open,high:high,low:low,close:close,vol:base*1e6*(0.5+Math.random())});
  }
  return out;
}

// MOCK NEWS
var MOCK_NEWS=[
  {title:"Bitcoin consolidates above key support as institutional demand rises",sentiment:"positive",source:"CoinDesk"},
  {title:"Ethereum upgrade scheduled - developers confirm deployment timeline",sentiment:"positive",source:"The Block"},
  {title:"Federal Reserve signals continued caution on interest rates",sentiment:"negative",source:"Reuters"},
  {title:"Solana DeFi TVL hits new high amid growing ecosystem activity",sentiment:"positive",source:"DeFi Llama"},
  {title:"SEC continues scrutiny of crypto exchanges, market reacts cautiously",sentiment:"negative",source:"Bloomberg"},
  {title:"BTC options market shows bullish positioning for Q2",sentiment:"positive",source:"Deribit Insights"},
  {title:"Crypto market cap surpasses $3T milestone for second time",sentiment:"positive",source:"CoinGecko"},
  {title:"Altcoin season signals emerge as BTC dominance softens",sentiment:"positive",source:"CryptoQuant"},
  {title:"Stablecoin supply hits record - dry powder building on sidelines",sentiment:"positive",source:"Glassnode"},
  {title:"Whale wallets accumulate ETH ahead of major protocol upgrade",sentiment:"positive",source:"Nansen"},
  {title:"Regulatory uncertainty weighs on crypto market sentiment",sentiment:"negative",source:"Financial Times"},
  {title:"Spot ETF inflows reach weekly record - BlackRock leads",sentiment:"positive",source:"Bloomberg ETF"},
];
function getMockNews(sym){
  return MOCK_NEWS.map(function(n,i){
    return{id:i,title:n.title,source:n.source,sentiment:n.sentiment,currencies:[sym||"BTC"],url:"#",published_at:new Date(Date.now()-i*2.1*3600000).toISOString(),votes:{positive:Math.floor(Math.random()*80)+5,negative:Math.floor(Math.random()*30),neutral:Math.floor(Math.random()*20)+2}};
  });
}

// API CACHE
var CACHE={};
async function apiFetch(url,ttl){
  var now=Date.now();
  if(CACHE[url]&&now-CACHE[url].ts<ttl)return CACHE[url].data;
  for(var attempt=0;attempt<3;attempt++){
    try{
      var res=await fetch(url);
      if(res.status===429){await new Promise(function(r){setTimeout(r,2000*Math.pow(2,attempt));});continue;}
      if(!res.ok)throw new Error("HTTP "+res.status);
      var data=await res.json();
      CACHE[url]={data:data,ts:Date.now()};
      return data;
    }catch(e){if(attempt===2)throw e;await new Promise(function(r){setTimeout(r,1000*Math.pow(2,attempt));});}
  }
}

// BINANCE FETCH -- supports all 6 timeframes
async function fetchBinance(coinId,tf){
  var coin=COINS.find(function(c){return c.id===coinId;});
  if(!coin||!coin.bsym)throw new Error("no symbol");
  var url="https://api.binance.com/api/v3/klines?symbol="+coin.bsym+"&interval="+tf.interval+"&limit="+tf.limit;
  var cacheTTL=tf.intraday?60000:5*60000;
  var raw=await apiFetch(url,cacheTTL);
  return raw.map(function(k){
    return{ts:k[0],d:ts2lbl(k[0],tf.interval),open:parseFloat(k[1]),high:parseFloat(k[2]),low:parseFloat(k[3]),close:parseFloat(k[4]),vol:parseFloat(k[5])};
  });
}
async function fetchBinanceForBacktest(coinId){
  var coin=COINS.find(function(c){return c.id===coinId;});
  if(!coin||!coin.bsym)throw new Error("no symbol");
  var raw=await apiFetch("https://api.binance.com/api/v3/klines?symbol="+coin.bsym+"&interval=1d&limit=120",3600000);
  return raw.map(function(k){return{ts:k[0],d:ts2lbl(k[0],"1d"),open:parseFloat(k[1]),high:parseFloat(k[2]),low:parseFloat(k[3]),close:parseFloat(k[4]),vol:parseFloat(k[5])};});
}

// NEWS API
async function fetchNews(sym){
  try{
    var url="https://cryptopanic.com/api/v1/posts/?auth_token=free&currencies="+(sym||"BTC")+"&kind=news&public=true";
    var data=await apiFetch(url,15*60000);
    if(!data||!data.results||!data.results.length)throw new Error("empty");
    return data.results.slice(0,15).map(function(item){
      var bulls=(item.votes||{}).positive||0,bears=(item.votes||{}).negative||0;
      var sentiment=bulls>bears*2?"positive":bears>bulls*2?"negative":"neutral";
      return{id:item.id,title:item.title,source:item.source?item.source.title:"Unknown",sentiment:sentiment,currencies:(item.currencies||[]).map(function(c){return c.code;}),url:item.url||"#",published_at:item.published_at||new Date().toISOString(),votes:item.votes||{positive:0,negative:0,neutral:0}};
    });
  }catch(_){return getMockNews(sym);}
}

// JSON PARSER
function parseJSON(text){
  if(!text)throw new Error("empty");
  var s=text.replace(/\u0060\u0060\u0060json|\u0060\u0060\u0060/g,"").trim();
  var a=s.indexOf("{"),b=s.lastIndexOf("}");
  if(a!==-1&&b>a)s=s.slice(a,b+1);
  try{return JSON.parse(s);}catch(_){}
  try{return JSON.parse(s.replace(/,\s*}/g,"}").replace(/,\s*]/g,"]"));}catch(_){}
  var sig=(text.match(/"signal"\s*:\s*"(\w+)"/)|| [])[1]||"HOLD";
  var conf=parseInt((text.match(/"confidence"\s*:\s*(\d+)"/)|| [])[1]||"55");
  return{signal:sig,confidence:conf,signalQuality:"C",_partial:true,summary:text.slice(0,300)};
}

// TA ENGINE
function ema(arr,n){
  if(!arr||arr.length<n)return(arr||[]).map(function(){return null;});
  var k=2/(n+1),out=[];
  for(var j=0;j<n-1;j++)out.push(null);
  var e=0;for(var j2=0;j2<n;j2++)e+=arr[j2];e/=n;out.push(e);
  for(var i=n;i<arr.length;i++){e=arr[i]*k+e*(1-k);out.push(e);}
  return out;
}
function calcRSI(p){
  var n=14;
  if(!p||p.length<=n)return(p||[]).map(function(){return null;});
  var out=[];for(var i=0;i<n;i++)out.push(null);
  var ag=0,al=0;
  for(var i2=1;i2<=n;i2++){var d=p[i2]-p[i2-1];if(d>0)ag+=d;else al-=d;}
  ag/=n;al/=n;out.push(al===0?100:100-100/(1+ag/al));
  for(var i3=n+1;i3<p.length;i3++){
    var d2=p[i3]-p[i3-1];
    ag=(ag*(n-1)+Math.max(d2,0))/n;al=(al*(n-1)+Math.max(-d2,0))/n;
    out.push(al===0?100:100-100/(1+ag/al));
  }
  return out;
}
function calcMACD(p){
  var empty={line:(p||[]).map(function(){return null;}),sig:(p||[]).map(function(){return null;}),hist:(p||[]).map(function(){return null;})};
  if(!p||p.length<35)return empty;
  var e12=ema(p,12),e26=ema(p,26);
  var line=p.map(function(_,i){return e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null;});
  var vs=25,vm=line.slice(vs).filter(function(v){return v!=null;});
  if(vm.length<9)return{line:line,sig:p.map(function(){return null;}),hist:p.map(function(){return null;})};
  var se=ema(vm,9);
  var sig=p.map(function(_,i){return i<vs?null:(se[i-vs]!=null?se[i-vs]:null);});
  var hist=p.map(function(_,i){return line[i]!=null&&sig[i]!=null?line[i]-sig[i]:null;});
  return{line:line,sig:sig,hist:hist};
}
function calcBB(p){
  var n=20;
  return p.map(function(_,i){
    if(i<n-1)return{u:null,m:null,l:null,w:null};
    var s=p.slice(i-n+1,i+1),m=s.reduce(function(a,b){return a+b;},0)/n;
    var std=Math.sqrt(s.reduce(function(a,b){return a+(b-m)*(b-m);},0)/n);
    return{u:m+2*std,m:m,l:m-2*std,w:(4*std)/m*100};
  });
}
function calcStoch(p){
  var n=14;
  return p.map(function(c,i){
    if(i<n-1)return null;
    var s=p.slice(i-n+1,i+1),h=Math.max.apply(null,s),l=Math.min.apply(null,s);
    return h===l?50:((c-l)/(h-l))*100;
  });
}
function calcWR(p){
  var n=14;
  return p.map(function(c,i){
    if(i<n-1)return null;
    var s=p.slice(i-n+1,i+1),h=Math.max.apply(null,s),l=Math.min.apply(null,s);
    return h===l?-50:((h-c)/(h-l))*-100;
  });
}
function calcCCI(p){
  var n=20;
  return p.map(function(c,i){
    if(i<n-1)return null;
    var s=p.slice(i-n+1,i+1),ma=s.reduce(function(a,b){return a+b;},0)/n;
    var md=s.reduce(function(a,b){return a+Math.abs(b-ma);},0)/n;
    return md===0?0:(c-ma)/(0.015*md);
  });
}
function calcMFI(p,v){
  var n=14;
  if(!p||!v||p.length<n+1)return(p||[]).map(function(){return null;});
  var out=[];for(var i=0;i<n;i++)out.push(null);
  for(var i2=n;i2<p.length;i2++){
    var pmf=0,nmf=0;
    for(var j=i2-n+1;j<=i2;j++){var rv=p[j]*(v[j]||0);if(p[j]>=p[j-1])pmf+=rv;else nmf+=rv;}
    out.push(nmf===0?100:100-100/(1+pmf/nmf));
  }
  return out;
}
function calcSAR(p){
  if(!p||p.length<5)return p.map(function(){return null;});
  var step=0.02,mx=0.2,bull=true,sar=p[0],ep=p[0],af=step,out=[null,null];
  for(var i=2;i<p.length;i++){
    sar=sar+af*(ep-sar);
    if(bull){if(p[i]<sar){bull=false;sar=ep;ep=p[i];af=step;}else if(p[i]>ep){ep=p[i];af=Math.min(af+step,mx);}}
    else{if(p[i]>sar){bull=true;sar=ep;ep=p[i];af=step;}else if(p[i]<ep){ep=p[i];af=Math.min(af+step,mx);}}
    out.push(sar);
  }
  return out;
}
function calcVWAP(p,v){
  if(!p||!v)return(p||[]).map(function(){return null;});
  var cpv=0,cv=0;
  return p.map(function(c,i){cpv+=c*(v[i]||0);cv+=(v[i]||0);return cv>0?cpv/cv:null;});
}
function calcFib(p){
  if(!p||p.length<10)return{};
  var sl=p.slice(-Math.min(50,p.length)),h=Math.max.apply(null,sl),l=Math.min.apply(null,sl),r=h-l;
  return{r100:h,r786:h-r*0.214,r618:h-r*0.382,r500:h-r*0.5,r382:h-r*0.618,r0:l};
}
function runTA(prices,volumes){
  if(!prices||prices.length<20)return{valid:false};
  var li=prices.length-1;
  var rsiA=calcRSI(prices),mac=calcMACD(prices);
  var e20=ema(prices,20),e50=ema(prices,Math.min(50,prices.length-2)),e9=ema(prices,9),e200=ema(prices,Math.min(200,prices.length-2));
  var bbA=calcBB(prices),stA=calcStoch(prices),wrA=calcWR(prices),ccA=calcCCI(prices);
  var sarA=calcSAR(prices),vwA=calcVWAP(prices,volumes),mfiA=calcMFI(prices,volumes);
  var fib=calcFib(prices);
  var srt=prices.slice(-Math.min(60,prices.length)).slice().sort(function(a,b){return a-b;});
  var support=srt[Math.floor(srt.length*0.08)],resistance=srt[Math.floor(srt.length*0.92)];
  var t3=Math.floor(prices.length/3);
  var early=prices.slice(0,t3).reduce(function(a,b){return a+b;},0)/t3;
  var late=prices.slice(-t3).reduce(function(a,b){return a+b;},0)/t3;
  var ch=(late-early)/early;
  var trend=ch>0.06?"BULLISH":ch>0.02?"MILD BULL":ch<-0.06?"BEARISH":ch<-0.02?"MILD BEAR":"SIDEWAYS";
  var price=prices[li];
  var checks=[
    rsiA[li]!=null?(rsiA[li]<50?-1:1):null,mac.hist[li]!=null?(mac.hist[li]>0?1:-1):null,
    e20[li]!=null&&e50[li]!=null?(e20[li]>e50[li]?1:-1):null,e20[li]!=null?(price>e20[li]?1:-1):null,
    e50[li]!=null?(price>e50[li]?1:-1):null,stA[li]!=null?(stA[li]<50?-1:1):null,
    wrA[li]!=null?(wrA[li]<-50?1:-1):null,ccA[li]!=null?(ccA[li]>0?1:-1):null,
    mfiA[li]!=null?(mfiA[li]>50?1:-1):null,sarA[li]!=null?(price>sarA[li]?1:-1):null,
    vwA[li]!=null?(price>vwA[li]?1:-1):null,
    e200[li]!=null?(price>e200[li]?1:-1):null,
    ch>0?1:-1,
  ].filter(function(v){return v!==null;});
  var bull=checks.filter(function(v){return v===1;}).length;
  var bear=checks.filter(function(v){return v===-1;}).length;
  var atr=null;
  if(prices.length>=15){var trs=prices.slice(1).map(function(c,i){return Math.abs(c-prices[i]);});atr=trs.slice(-14).reduce(function(a,b){return a+b;},0)/14;}
  return{
    valid:true,price:price,trend:trend,bull:bull,bear:bear,
    rsi:rsiA[li],macdH:mac.hist[li],macdL:mac.line[li],macdS:mac.sig[li],
    e9:e9[li],e20:e20[li],e50:e50[li],e200:e200[li],e200:e200[li],
    bbU:bbA[li]?bbA[li].u:null,bbM:bbA[li]?bbA[li].m:null,bbL:bbA[li]?bbA[li].l:null,bbW:bbA[li]?bbA[li].w:null,
    stoch:stA[li],wr:wrA[li],cci:ccA[li],sar:sarA[li],sarBull:price>(sarA[li]||0),
    vwap:vwA[li],mfi:mfiA[li],fib:fib,support:support,resistance:resistance,atr:atr,
    arrays:{rsiA:rsiA,macdH:mac.hist,macdL:mac.line,macdS:mac.sig,e20:e20,e50:e50,e200:e200,bbA:bbA,stA:stA,wrA:wrA,ccA:ccA,sarA:sarA,vwA:vwA,mfiA:mfiA},
  };
}

// PEARSON CORRELATION
function pearson(a,b){
  if(!a||!b||a.length<5)return 0;
  var n=Math.min(a.length,b.length);
  var meanA=a.slice(-n).reduce(function(s,v){return s+v;},0)/n;
  var meanB=b.slice(-n).reduce(function(s,v){return s+v;},0)/n;
  var num=0,da=0,db=0;
  for(var i=0;i<n;i++){
    var devA=a[a.length-n+i]-meanA,devB=b[b.length-n+i]-meanB;
    num+=devA*devB;da+=devA*devA;db+=devB*devB;
  }
  var denom=Math.sqrt(da*db);
  return denom===0?0:Math.max(-1,Math.min(1,num/denom));
}

// CORRELATION COLOR
function corrColor(v){
  var abs=Math.abs(v);
  if(v>0.7)return"#00cc77";
  if(v>0.4)return"#55aa44";
  if(v>0)return"#337733";
  if(v>-0.4)return"#773333";
  if(v>-0.7)return"#cc4444";
  return"#ff2233";
}

// BACKTEST ENGINE
function runBacktest(candles,strategy){
  if(!candles||candles.length<30)return null;
  var prices=candles.map(function(c){return c.close;});
  var vols=candles.map(function(c){return c.vol;});
  var rsiA=calcRSI(prices),e9A=ema(prices,9),e20A=ema(prices,20);
  var mac=calcMACD(prices),stA=calcStoch(prices);
  var capital=10000,position=0,entryPrice=0,trades=[],equity=[];
  var peak=capital,maxDD=0;
  for(var i=20;i<prices.length;i++){
    var rsiV=rsiA[i],e9v=e9A[i],e20v=e20A[i];
    var hist=mac.hist[i],histPrev=mac.hist[i-1];
    var stoch=stA[i],price=prices[i];
    var signal="HOLD";
    if(strategy==="RSI"){if(rsiV!=null&&rsiV<30)signal="BUY";else if(rsiV!=null&&rsiV>70)signal="SELL";}
    else if(strategy==="EMA"){if(e9v!=null&&e20v!=null&&e9A[i-1]!=null&&e20A[i-1]!=null){if(e9A[i-1]<e20A[i-1]&&e9v>e20v)signal="BUY";else if(e9A[i-1]>e20A[i-1]&&e9v<e20v)signal="SELL";}}
    else if(strategy==="MACD"){if(hist!=null&&histPrev!=null){if(histPrev<0&&hist>0)signal="BUY";else if(histPrev>0&&hist<0)signal="SELL";}}
    else if(strategy==="COMBINED"){
      var bs=0,brs=0;
      if(rsiV!=null){if(rsiV<40)bs++;if(rsiV>60)brs++;}
      if(hist!=null&&histPrev!=null){if(histPrev<0&&hist>0)bs++;if(histPrev>0&&hist<0)brs++;}
      if(e9v!=null&&e20v!=null){if(e9v>e20v)bs++;if(e9v<e20v)brs++;}
      if(stoch!=null){if(stoch<25)bs++;if(stoch>75)brs++;}
      if(bs>=3&&position===0)signal="BUY";else if(brs>=3&&position>0)signal="SELL";
    }
    if(signal==="BUY"&&position===0){position=capital/price;entryPrice=price;}
    else if(signal==="SELL"&&position>0){
      var exitVal=position*price,pnl=exitVal-capital,pct=(exitVal/capital-1)*100;
      trades.push({entry:entryPrice,exit:price,pnl:pnl,pct:pct,date:candles[i].d,win:pnl>0});
      capital=exitVal;position=0;
    }
    var pv=position>0?position*price:capital;
    if(pv>peak)peak=pv;
    var dd=(peak-pv)/peak*100;if(dd>maxDD)maxDD=dd;
    equity.push({d:candles[i].d,value:pv,price:price});
  }
  if(position>0){capital=position*prices[prices.length-1];position=0;}
  var wins=trades.filter(function(t){return t.win;});
  var losses=trades.filter(function(t){return !t.win;});
  // Sharpe Ratio (annualised, risk-free=0)
  var equityRets=equity.slice(1).map(function(e,i){return equity[i].value>0?(e.value-equity[i].value)/equity[i].value:0;});
  var meanR=equityRets.length>0?equityRets.reduce(function(a,b){return a+b;},0)/equityRets.length:0;
  var stdR=equityRets.length>1?Math.sqrt(equityRets.reduce(function(a,b){return a+(b-meanR)*(b-meanR);},0)/equityRets.length):0;
  var sharpe=stdR>0?(meanR/stdR)*Math.sqrt(252):0;
  // Sortino (downside deviation only)
  var downRets=equityRets.filter(function(r){return r<0;});
  var downStd=downRets.length>1?Math.sqrt(downRets.reduce(function(a,b){return a+b*b;},0)/downRets.length):0.0001;
  var sortino=downStd>0?(meanR/downStd)*Math.sqrt(252):0;
  // Profit factor
  var grossWin=wins.reduce(function(a,t){return a+t.pnl;},0);
  var grossLoss=Math.abs(losses.reduce(function(a,t){return a+t.pnl;},0));
  var profitFactor=grossLoss>0?grossWin/grossLoss:wins.length>0?999:0;
  var avgLoss=losses.length>0?losses.reduce(function(a,b){return a+b.pct;},0)/losses.length:0;
  return{trades:trades,equity:equity,totalReturn:(capital/10000-1)*100,winRate:trades.length>0?wins.length/trades.length*100:0,maxDrawdown:maxDD,numTrades:trades.length,finalValue:capital,startValue:10000,bhReturn:(prices[prices.length-1]/prices[20]-1)*100,avgWin:wins.length>0?wins.reduce(function(a,b){return a+b.pct;},0)/wins.length:0,avgLoss:avgLoss,sharpe:parseFloat(sharpe.toFixed(2)),sortino:parseFloat(sortino.toFixed(2)),profitFactor:parseFloat(profitFactor.toFixed(2))};
}

// TELEGRAM BOT HELPERS
async function sendTelegramMessage(botToken, chatId, text) {
  if(!botToken||!chatId) return false;
  try {
    var url = "https://api.telegram.org/bot"+botToken+"/sendMessage";
    var res = await fetch(url, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({chat_id:chatId, text:text, parse_mode:"HTML"})
    });
    return res.ok;
  } catch(_) { return false; }
}

function buildTelegramSignalMsg(coin, signal, confidence, grade, price, tf) {
  var em = signal==="BUY"?"<b>BUY</b>":signal==="SELL"?"<b>SELL</b>":"<b>HOLD</b>";
  return "<b>SIGNALIX PRO ALERT</b>\n" +
    "Coin: <b>"+coin+"</b>\n" +
    "Signal: "+em+"\n" +
    "Grade: <b>"+grade+"</b>\n" +
    "Confidence: <b>"+confidence+"%</b>\n" +
    "Price: <b>"+price+"</b>\n" +
    "Timeframe: "+tf+"\n" +
    "<i>Educational analysis only - not financial advice.</i>";
}

// SOCIAL DATA HELPERS
var SOCIAL_MOCK = {
  bitcoin:{galaxyScore:72,altRank:1,socialVolume:98400,sentiment:0.68,change24h:12,trending:true},
  ethereum:{galaxyScore:65,altRank:3,socialVolume:44200,sentiment:0.61,change24h:8,trending:false},
  solana:{galaxyScore:71,altRank:5,socialVolume:32100,sentiment:0.73,change24h:24,trending:true},
  binancecoin:{galaxyScore:55,altRank:8,socialVolume:12300,sentiment:0.52,change24h:-3,trending:false},
  ripple:{galaxyScore:58,altRank:6,socialVolume:18900,sentiment:0.55,change24h:5,trending:false},
  cardano:{galaxyScore:52,altRank:12,socialVolume:9800,sentiment:0.49,change24h:-6,trending:false},
  "avalanche-2":{galaxyScore:61,altRank:9,socialVolume:8400,sentiment:0.62,change24h:15,trending:true},
  chainlink:{galaxyScore:59,altRank:11,socialVolume:7200,sentiment:0.58,change24h:9,trending:false},
  dogecoin:{galaxyScore:63,altRank:7,socialVolume:28600,sentiment:0.71,change24h:31,trending:true},
  polkadot:{galaxyScore:48,altRank:18,socialVolume:5100,sentiment:0.45,change24h:-8,trending:false},
};

async function fetchSocialData(coinId) {
  // Try LunarCrush free API (public endpoint)
  try {
    var sym = (COINS.find(function(c){return c.id===coinId;})||{}).sym||"BTC";
    var url = "https://lunarcrush.com/api4/public/coins/"+sym+"/v1";
    var data = await apiFetch(url, 15*60000);
    if(data && data.data) {
      var d = data.data;
      return {
        galaxyScore: d.galaxy_score||50,
        altRank: d.alt_rank||50,
        socialVolume: d.social_volume_24h||0,
        sentiment: d.average_sentiment||0.5,
        change24h: d.social_volume_24h_change||0,
        trending: (d.galaxy_score||0) > 65,
      };
    }
  } catch(_) {}
  return SOCIAL_MOCK[coinId] || {galaxyScore:50,altRank:50,socialVolume:5000,sentiment:0.5,change24h:0,trending:false};
}

// WHALE ALERT HELPERS
var WHALE_MOCK = [
  {id:1,blockchain:"bitcoin",amount:2840,amountUsd:238000000,from:"unknown",to:"binance",type:"exchange_deposit",symbol:"BTC",ts:Date.now()-900000},
  {id:2,blockchain:"ethereum",amount:18500,amountUsd:29200000,from:"coinbase",to:"unknown",type:"exchange_withdrawal",symbol:"ETH",ts:Date.now()-1800000},
  {id:3,blockchain:"bitcoin",amount:1200,amountUsd:100800000,from:"unknown",to:"unknown",type:"transfer",symbol:"BTC",ts:Date.now()-2700000},
  {id:4,blockchain:"solana",amount:540000,amountUsd:70700000,from:"unknown",to:"kraken",type:"exchange_deposit",symbol:"SOL",ts:Date.now()-3600000},
  {id:5,blockchain:"ethereum",amount:8200,amountUsd:12900000,from:"okx",to:"unknown",type:"exchange_withdrawal",symbol:"ETH",ts:Date.now()-4500000},
  {id:6,blockchain:"bitcoin",amount:650,amountUsd:54600000,from:"binance",to:"unknown",type:"exchange_withdrawal",symbol:"BTC",ts:Date.now()-5400000},
  {id:7,blockchain:"ripple",amount:45000000,amountUsd:98100000,from:"unknown",to:"bitstamp",type:"exchange_deposit",symbol:"XRP",ts:Date.now()-6300000},
  {id:8,blockchain:"bitcoin",amount:380,amountUsd:31900000,from:"unknown",to:"unknown",type:"transfer",symbol:"BTC",ts:Date.now()-7200000},
];

async function fetchWhaleAlerts(minUsd) {
  try {
    var url = "https://api.whale-alert.io/v1/transactions?api_key=demo&min_value="+(minUsd||1000000)+"&limit=20";
    var data = await apiFetch(url, 5*60000);
    if(data && data.transactions && data.transactions.length) {
      return data.transactions.map(function(t) {
        return {
          id: t.id, blockchain: t.blockchain, symbol: t.symbol,
          amount: t.amount, amountUsd: t.amount_usd,
          from: t.from ? t.from.owner_type||t.from.address_type||"unknown" : "unknown",
          to: t.to ? t.to.owner_type||t.to.address_type||"unknown" : "unknown",
          type: t.transaction_type,
          ts: t.timestamp*1000,
        };
      });
    }
  } catch(_) {}
  return WHALE_MOCK;
}

function whaleSentiment(tx) {
  // exchange_deposit = selling pressure (bearish), exchange_withdrawal = buying/hodl (bullish)
  if(tx.type==="exchange_deposit") return "bearish";
  if(tx.type==="exchange_withdrawal") return "bullish";
  return "neutral";
}

// PAPER TRADING ENGINE
// =====================================================================
// ADVANCED PAPER TRADING ENGINE
// Supports: Market/Limit/Stop/Stop-Limit/OCO/Trailing
//           Long/Short, Leverage 1x-100x, DCA Bot, Grid Bot
// =====================================================================

function createPaperAccount() {
  return {
    cash: 10000, positions: {}, trades: [], orders: [],
    bots: [], startVal: 10000, created: Date.now(),
  };
}

// Liquidation price for leveraged positions
function calcLiqPrice(entryPrice, leverage, direction) {
  var maintenanceMargin = 0.005; // 0.5%
  if (direction === "LONG") return entryPrice * (1 - (1/leverage) + maintenanceMargin);
  return entryPrice * (1 + (1/leverage) - maintenanceMargin);
}

// Margin required for leveraged position
function calcMargin(usd, leverage) { return usd / leverage; }

// Unrealized P&L for position
function calcUPnL(pos, livePrice) {
  if (pos.direction === "SHORT") {
    return (pos.entryPrice - livePrice) * pos.qty * pos.leverage;
  }
  return (livePrice - pos.entryPrice) * pos.qty * pos.leverage;
}

// Open position (long or short, with leverage)
function paperOpenPosition(account, coin, price, direction, leverage, slPct, tpPct, trailPct, usdRisk) {
  leverage = leverage || 1;
  var margin = usdRisk || Math.min(account.cash * 0.95, account.cash);
  if (margin < 5) return { error: "Insufficient cash" };
  if (margin > account.cash) return { error: "Not enough cash" };
  var notional = margin * leverage;
  var qty = notional / price;
  var sl = null, tp = null, trailDist = null;
  if (direction === "LONG") {
    if (slPct > 0) sl = price * (1 - slPct / 100);
    if (tpPct > 0) tp = price * (1 + tpPct / 100);
    if (trailPct > 0) trailDist = price * trailPct / 100;
  } else {
    if (slPct > 0) sl = price * (1 + slPct / 100);
    if (tpPct > 0) tp = price * (1 - tpPct / 100);
    if (trailPct > 0) trailDist = price * trailPct / 100;
  }
  var liqPrice = leverage > 1 ? calcLiqPrice(price, leverage, direction) : null;
  var pos = {
    id: Date.now(), sym: coin.sym, coinId: coin.id, col: coin.col,
    direction: direction, leverage: leverage,
    entryPrice: price, qty: qty, margin: margin, notional: notional,
    sl: sl, tp: tp, trailDist: trailDist, trailPeak: price,
    liqPrice: liqPrice, ts: Date.now(),
  };
  var newPos = Object.assign({}, account.positions);
  var key = coin.id + "_" + direction;
  newPos[key] = pos;
  var trade = {
    type: "OPEN " + direction, coin: coin.sym, direction: direction,
    leverage: leverage, qty: qty, price: price, margin: margin,
    notional: notional, sl: sl, tp: tp, ts: Date.now(),
  };
  return Object.assign({}, account, {
    cash: account.cash - margin,
    positions: newPos,
    trades: account.trades.concat([trade]),
  });
}

// Close position
function paperClosePosition(account, posKey, closePrice, reason) {
  var pos = account.positions[posKey];
  if (!pos) return { error: "No position" };
  var upnl = calcUPnL(pos, closePrice);
  var returnCash = pos.margin + upnl;
  if (returnCash < 0) returnCash = 0; // liquidated
  var pnlPct = (upnl / pos.margin) * 100;
  var newPos = Object.assign({}, account.positions);
  delete newPos[posKey];
  var trade = {
    type: "CLOSE " + pos.direction, coin: pos.sym, direction: pos.direction,
    leverage: pos.leverage, qty: pos.qty,
    entryPrice: pos.entryPrice, closePrice: closePrice,
    pnl: upnl, pnlPct: pnlPct, margin: pos.margin, ts: Date.now(),
    reason: reason || "manual",
  };
  return Object.assign({}, account, {
    cash: account.cash + returnCash,
    positions: newPos,
    trades: account.trades.concat([trade]),
  });
}

// Place pending order (limit/stop/stop-limit/OCO)
function paperPlaceOrder(account, order) {
  var newOrder = Object.assign({}, order, { id: Date.now(), status: "PENDING", ts: Date.now() });
  return Object.assign({}, account, { orders: account.orders.concat([newOrder]) });
}

// Cancel pending order
function paperCancelOrder(account, orderId) {
  return Object.assign({}, account, {
    orders: account.orders.filter(function(o) { return o.id !== orderId; }),
  });
}

// Check + execute all pending orders against live prices
function paperCheckOrders(account, livePrices) {
  var acc = account;
  var toRemove = [];
  acc.orders.forEach(function(order) {
    var lp = livePrices[order.coinId];
    if (lp == null) return;
    var triggered = false;
    if (order.type === "LIMIT_BUY" && lp <= order.triggerPrice) triggered = true;
    if (order.type === "LIMIT_SELL" && lp >= order.triggerPrice) triggered = true;
    if (order.type === "STOP_BUY" && lp >= order.triggerPrice) triggered = true;
    if (order.type === "STOP_SELL" && lp <= order.triggerPrice) triggered = true;
    if (order.type === "STOP_LIMIT_BUY" && lp >= order.stopPrice && lp <= order.limitPrice) triggered = true;
    if (order.type === "STOP_LIMIT_SELL" && lp <= order.stopPrice && lp >= order.limitPrice) triggered = true;
    if (!triggered) return;
    var coin = COINS.find(function(c) { return c.id === order.coinId; });
    if (!coin) return;
    var execPrice = order.limitPrice || lp;
    var result = paperOpenPosition(acc, coin, execPrice, order.direction || "LONG", order.leverage || 1, order.slPct || 0, order.tpPct || 0, 0, order.marginUsd);
    if (!result.error) {
      acc = result;
      toRemove.push(order.id);
      // OCO: cancel the paired order
      if (order.ocoId) toRemove.push(order.ocoId);
    }
  });
  if (toRemove.length) {
    acc = Object.assign({}, acc, { orders: acc.orders.filter(function(o) { return !toRemove.includes(o.id); }) });
  }
  return acc;
}

// Check SL/TP/Liquidation/Trailing on open positions
function paperCheckPositions(account, livePrices) {
  var acc = account;
  Object.keys(acc.positions).forEach(function(key) {
    var pos = acc.positions[key];
    var lp = livePrices[pos.coinId];
    if (lp == null) return;
    // Update trailing stop peak
    if (pos.trailDist != null) {
      var newPeak = pos.direction === "LONG"
        ? Math.max(pos.trailPeak || pos.entryPrice, lp)
        : Math.min(pos.trailPeak || pos.entryPrice, lp);
      if (newPeak !== pos.trailPeak) {
        var updatedPos = Object.assign({}, pos, { trailPeak: newPeak });
        var newPosMap = Object.assign({}, acc.positions);
        newPosMap[key] = updatedPos;
        acc = Object.assign({}, acc, { positions: newPosMap });
        pos = updatedPos;
      }
      // Dynamic trail SL
      if (pos.direction === "LONG") {
        var dynSL = pos.trailPeak - pos.trailDist;
        if (lp <= dynSL) { acc = paperClosePosition(acc, key, lp, "trailing-stop"); return; }
      } else {
        var dynSL2 = pos.trailPeak + pos.trailDist;
        if (lp >= dynSL2) { acc = paperClosePosition(acc, key, lp, "trailing-stop"); return; }
      }
    }
    // Liquidation
    if (pos.liqPrice != null) {
      var liq = pos.direction === "LONG" ? lp <= pos.liqPrice : lp >= pos.liqPrice;
      if (liq) { acc = paperClosePosition(acc, key, lp, "liquidated"); return; }
    }
    // Stop loss
    if (pos.sl != null) {
      var slHit = pos.direction === "LONG" ? lp <= pos.sl : lp >= pos.sl;
      if (slHit) { acc = paperClosePosition(acc, key, lp, "stop-loss"); return; }
    }
    // Take profit
    if (pos.tp != null) {
      var tpHit = pos.direction === "LONG" ? lp >= pos.tp : lp <= pos.tp;
      if (tpHit) { acc = paperClosePosition(acc, key, lp, "take-profit"); return; }
    }
  });
  return acc;
}

// DCA Bot tick: buy if price dropped X% from last buy
function paperDcaTick(account, bot, livePrices) {
  var lp = livePrices[bot.coinId];
  if (!lp) return account;
  var now = Date.now();
  if (bot.lastBuyTime && now - bot.lastBuyTime < bot.intervalMs) return account;
  var shouldBuy = !bot.lastBuyPrice || lp <= bot.lastBuyPrice * (1 - bot.dropPct / 100);
  if (!shouldBuy && bot.lastBuyTime) return account;
  if (account.cash < bot.usdPerBuy) return account;
  if (bot.buyCount >= bot.maxBuys) return account;
  var coin = COINS.find(function(c) { return c.id === bot.coinId; });
  if (!coin) return account;
  var result = paperOpenPosition(account, coin, lp, "LONG", 1, 0, 0, 0, bot.usdPerBuy);
  if (result.error) return account;
  var newBots = account.bots.map(function(b) {
    return b.id === bot.id ? Object.assign({}, b, { lastBuyPrice: lp, lastBuyTime: now, buyCount: b.buyCount + 1 }) : b;
  });
  return Object.assign({}, result, { bots: newBots });
}

// Grid Bot: place buy orders below current price, sell orders above
function initGridBot(bot, currentPrice) {
  var step = (bot.upperPrice - bot.lowerPrice) / bot.gridCount;
  var levels = [];
  for (var i = 0; i <= bot.gridCount; i++) {
    var price = bot.lowerPrice + step * i;
    levels.push({ price: parseFloat(price.toFixed(8)), type: price < currentPrice ? "BUY" : "SELL" });
  }
  return levels;
}

function paperPortfolioValue(account, coins2) {
  var posVal = Object.keys(account.positions).reduce(function(sum, key) {
    var pos = account.positions[key];
    var lv = coins2.find(function(c) { return c.id === pos.coinId; });
    var lp = lv ? lv.current_price : pos.entryPrice;
    var upnl = calcUPnL(pos, lp);
    return sum + pos.margin + upnl;
  }, 0);
  return account.cash + posVal;
}
// =====================================================================

// =====================================================================
// INSTITUTIONAL ANALYTICS ENGINE
// Bloomberg-grade: VaR/CVaR, Factor Analysis, Volatility Regime,
// Portfolio Quality Radar, Risk Decomposition, Drawdown Analytics
// =====================================================================

// --- STATISTICAL HELPERS ---
function mean(arr){return arr.reduce(function(a,b){return a+b;},0)/arr.length;}
function stdDev(arr){var m=mean(arr);return Math.sqrt(arr.reduce(function(a,b){return a+(b-m)*(b-m);},0)/arr.length);}
function skewness(arr){var m=mean(arr),s=stdDev(arr);if(s===0)return 0;return arr.reduce(function(a,b){return a+Math.pow((b-m)/s,3);},0)/arr.length;}
function kurtosis(arr){var m=mean(arr),s=stdDev(arr);if(s===0)return 0;return arr.reduce(function(a,b){return a+Math.pow((b-m)/s,4);},0)/arr.length;}
function percentile(arr,p){var s=arr.slice().sort(function(a,b){return a-b;});var i=(p/100)*(s.length-1);var lo=Math.floor(i),hi=Math.ceil(i),f=i-lo;return s[lo]+(s[hi]-s[lo])*f;}
function dailyReturns(prices){var r=[];for(var i=1;i<prices.length;i++)r.push((prices[i]-prices[i-1])/prices[i-1]);return r;}

// --- VaR / CVaR ENGINE ---
function calcVaRCVaR(returns, confidence) {
  if(!returns||returns.length<10)return{var95:0,var99:0,cvar95:0,cvar99:0,skew:0,kurt:0,jarqueBera:0};
  var sorted=returns.slice().sort(function(a,b){return a-b;});
  var n=sorted.length;
  var var95=percentile(returns,5);   // 5th percentile = 95% VaR
  var var99=percentile(returns,1);
  var tailIdx95=Math.floor(n*0.05);
  var tailIdx99=Math.floor(n*0.01);
  var cvar95=sorted.slice(0,tailIdx95||1).reduce(function(a,b){return a+b;},0)/(tailIdx95||1);
  var cvar99=sorted.slice(0,tailIdx99||1).reduce(function(a,b){return a+b;},0)/(tailIdx99||1);
  var sk=skewness(returns),ku=kurtosis(returns);
  var jb=n/6*(sk*sk+(ku-3)*(ku-3)/4);
  return{var95:var95,var99:var99,cvar95:cvar95,cvar99:cvar99,skew:sk,kurt:ku,jarqueBera:jb,
    maxLoss:sorted[0],worstDay:sorted[0],bestDay:sorted[n-1],
    tailRatio:Math.abs(cvar95/var95)||1};
}

// --- DRAWDOWN ENGINE ---
function calcDrawdowns(prices) {
  if(!prices||prices.length<5)return{maxDD:0,avgDD:0,currentDD:0,recoveryDays:0,calmar:0,underwater:[]};
  var peak=prices[0],drawdowns=[],underwater=[];
  var inDD=false,ddStart=0,ddDepth=0,totalDD=0,ddCount=0;
  prices.forEach(function(p,i){
    if(p>peak){peak=p;if(inDD){drawdowns.push(ddDepth);totalDD+=ddDepth;ddCount++;inDD=false;ddDepth=0;}}
    var dd=(p-peak)/peak*100;
    underwater.push(dd);
    if(dd<-0.5){if(!inDD){inDD=true;ddStart=i;}ddDepth=Math.min(ddDepth,dd);}
  });
  if(inDD){drawdowns.push(ddDepth);totalDD+=ddDepth;ddCount++;}
  var maxDD=drawdowns.length?Math.min.apply(null,drawdowns):0;
  var avgDD=ddCount?totalDD/ddCount:0;
  var currentDD=underwater[underwater.length-1]||0;
  var totalReturn=(prices[prices.length-1]-prices[0])/prices[0]*100;
  var annReturn=totalReturn/(prices.length/252);
  var calmar=maxDD!==0?annReturn/Math.abs(maxDD):0;
  // Estimate recovery: avg days between drawdowns
  var recoveryDays=ddCount?Math.round(prices.length/ddCount):0;
  return{maxDD:maxDD,avgDD:avgDD,currentDD:currentDD,calmar:calmar,
    recoveryDays:recoveryDays,underwater:underwater,drawdownCount:ddCount,totalReturn:totalReturn};
}

// --- FACTOR ANALYSIS ENGINE (crypto-adapted Fama-French) ---
function calcFactors(candles, allCandlesMap) {
  if(!candles||candles.length<30)return{valid:false};
  var prices=candles.map(function(c){return c.close;});
  var rets=dailyReturns(prices);
  var n=prices.length;
  
  // BETA: correlation with average of all assets (market proxy)
  var mktRets=[];
  if(allCandlesMap&&Object.keys(allCandlesMap).length>2){
    var nBars=Math.min.apply(null,Object.values(allCandlesMap).map(function(c){return c.length;}));
    for(var i=1;i<nBars;i++){
      var avgRet=0,cnt=0;
      Object.values(allCandlesMap).forEach(function(cd){if(cd[i]&&cd[i-1]){avgRet+=(cd[i].close-cd[i-1].close)/cd[i-1].close;cnt++;}});
      mktRets.push(cnt>0?avgRet/cnt:0);
    }
  }
  var beta=1,mktCorr=0;
  if(mktRets.length>5){
    var assetRets=rets.slice(-mktRets.length);
    var cov=0,varM=0;
    var ma=mean(mktRets),mr=mean(assetRets);
    mktRets.forEach(function(m,i){cov+=(m-ma)*(assetRets[i]-mr);varM+=(m-ma)*(m-ma);});
    beta=varM>0?cov/varM:1;
    mktCorr=varM>0&&stdDev(assetRets)>0?cov/(Math.sqrt(varM)*stdDev(assetRets)*mktRets.length):0;
  }
  
  // MOMENTUM: 1m, 3m returns
  var mom1m=n>20?(prices[n-1]-prices[n-20])/prices[n-20]*100:0;
  var mom3m=n>60?(prices[n-1]-prices[n-60])/prices[n-60]*100:0;
  var momScore=(mom1m>0?1:0)*50+(mom3m>0?1:0)*50;
  
  // SIZE: market cap proxy via volume
  var avgVol=candles.slice(-20).reduce(function(a,c){return a+c.vol;},0)/20;
  
  // VOLATILITY (Low Vol factor - inverse)
  var vol30=stdDev(rets.slice(-30))*Math.sqrt(365)*100;
  var volScore=vol30<30?80:vol30<60?50:vol30<90?30:10;
  
  // LIQUIDITY: avg volume consistency
  var vols=candles.slice(-20).map(function(c){return c.vol;});
  var volCV=stdDev(vols)/mean(vols);
  var liqScore=volCV<0.3?80:volCV<0.6?60:volCV<1?40:20;
  
  // CARRY: trend alignment (price above key MAs)
  var ema20arr=ema(prices,20),ema50arr=ema(prices,Math.min(50,n-2));
  var p=prices[n-1],e20=ema20arr[n-1],e50=ema50arr[n-1];
  var carryScore=(p>e20?33:0)+(p>e50?33:0)+(e20>e50?34:0);
  
  // VALUE: mean reversion from ATH
  var ath=Math.max.apply(null,prices);
  var athDiscount=(ath-p)/ath*100;
  var valueScore=athDiscount>80?90:athDiscount>60?70:athDiscount>40?50:athDiscount>20?35:20;
  
  // QUALITY: Sharpe-like metric
  var sr=stdDev(rets)>0?mean(rets)/stdDev(rets)*Math.sqrt(365):0;
  var qualityScore=sr>2?90:sr>1?70:sr>0?50:sr>-0.5?30:10;
  
  return{
    valid:true,
    beta:parseFloat(beta.toFixed(3)),
    mktCorr:parseFloat(mktCorr.toFixed(3)),
    factors:[
      {name:"Momentum",score:momScore,signal:momScore>60?"BULLISH":momScore>40?"NEUTRAL":"BEARISH",val:mom1m.toFixed(1)+"%",desc:"1M price momentum"},
      {name:"Low Volatility",score:volScore,signal:volScore>60?"FAVORABLE":volScore>35?"NEUTRAL":"AVOID",val:vol30.toFixed(0)+"%",desc:"Annualized volatility (lower=better)"},
      {name:"Liquidity",score:liqScore,signal:liqScore>60?"LIQUID":liqScore>35?"MODERATE":"ILLIQUID",val:(volCV*100).toFixed(0)+"% CV",desc:"Volume consistency score"},
      {name:"Carry",score:carryScore,signal:carryScore>60?"BULLISH":carryScore>35?"NEUTRAL":"BEARISH",val:carryScore+"/100",desc:"Trend alignment vs MAs"},
      {name:"Value",score:valueScore,signal:valueScore>60?"UNDERVALUED":valueScore>35?"FAIR":"OVERVALUED",val:athDiscount.toFixed(0)+"% off ATH",desc:"Mean reversion potential"},
      {name:"Quality",score:qualityScore,signal:qualityScore>60?"HIGH":qualityScore>35?"MEDIUM":"LOW",val:sr.toFixed(2)+" SR",desc:"Risk-adjusted return quality"},
    ],
    overallScore:Math.round((momScore+volScore+liqScore+carryScore+valueScore+qualityScore)/6),
  };
}

// --- VOLATILITY REGIME ENGINE ---
function detectVolRegime(returns) {
  if(!returns||returns.length<30)return{regime:"UNKNOWN",score:50,col:"#4a5280"};
  var rv20=stdDev(returns.slice(-20))*Math.sqrt(365)*100;
  var rv60=stdDev(returns.slice(-60))*Math.sqrt(365)*100;
  var rv=stdDev(returns)*Math.sqrt(365)*100;
  
  // Regime thresholds (crypto-calibrated)
  var regime,score,col,desc,tradingBias;
  if(rv20<30){
    regime="CALM"; score=15; col="#00ff9d";
    desc="Low volatility. Trend following and carry strategies work well. Risk-on.";
    tradingBias="TREND FOLLOWING";
  } else if(rv20<55){
    regime="NORMAL"; score=35; col="#aaff00";
    desc="Average volatility. All strategies viable. Standard position sizing.";
    tradingBias="BALANCED";
  } else if(rv20<80){
    regime="ELEVATED"; score=60; col="#ffaa00";
    desc="Above-average vol. Reduce size 30-40%. Mean reversion works better.";
    tradingBias="MEAN REVERSION";
  } else if(rv20<120){
    regime="STRESSED"; score=80; col="#ff6600";
    desc="High volatility. Reduce size 50-60%. Avoid new longs. Hedge or cash.";
    tradingBias="DEFENSIVE";
  } else {
    regime="CRISIS"; score=95; col="#ff2d55";
    desc="Extreme volatility. Capital preservation only. Close positions. Cash.";
    tradingBias="CAPITAL PRESERVATION";
  }
  
  // Vol trend (rising = bad, falling = good)
  var volTrend=rv20>rv60?"RISING":"FALLING";
  var regimeStability=Math.abs(rv20-rv60)/rv60*100;
  
  // Historical regime time distribution
  var windows=[];
  for(var i=30;i<returns.length;i+=5){
    var wv=stdDev(returns.slice(i-20,i))*Math.sqrt(365)*100;
    windows.push(wv<30?"CALM":wv<55?"NORMAL":wv<80?"ELEVATED":wv<120?"STRESSED":"CRISIS");
  }
  var regimePct={CALM:0,NORMAL:0,ELEVATED:0,STRESSED:0,CRISIS:0};
  windows.forEach(function(r){regimePct[r]++;});
  Object.keys(regimePct).forEach(function(k){regimePct[k]=parseFloat((regimePct[k]/windows.length*100).toFixed(1));});
  
  return{regime:regime,score:score,col:col,rv20:rv20,rv60:rv60,rv:rv,
    desc:desc,tradingBias:tradingBias,volTrend:volTrend,
    regimeStability:regimeStability.toFixed(1),regimePct:regimePct};
}

// --- RISK DECOMPOSITION ENGINE ---
function calcRiskDecomp(returns, prices, candles) {
  if(!returns||returns.length<20)return null;
  var totalVol=stdDev(returns)*Math.sqrt(365)*100;
  
  // Systematic risk (beta to market)
  var systematic=Math.min(65,Math.abs(ema(prices,20)[prices.length-1]/prices[prices.length-1]-1)*100+25);
  
  // Idiosyncratic risk
  var idiosyncratic=100-systematic;
  
  // Component breakdown (approximate, crypto-adapted)
  var vols=candles.slice(-20).map(function(c){return c.vol;});
  var volSpike=stdDev(vols)/mean(vols);
  
  var components=[
    {name:"Market (Beta)",pct:Math.round(systematic*0.55),col:"#ff2d55",signal:"SYSTEMATIC",desc:"Broad market exposure"},
    {name:"Momentum",pct:Math.round(systematic*0.2),col:"#ffaa00",signal:"FACTOR",desc:"Trend & momentum exposure"},
    {name:"Liquidity",pct:Math.round(volSpike*15+5),col:"#0088ff",signal:volSpike>0.8?"ELEVATED":"NORMAL",desc:"Volume instability risk"},
    {name:"Volatility",pct:Math.round(idiosyncratic*0.4),col:"#c44dff",signal:totalVol>60?"HIGH":"MODERATE",desc:"Asset-specific vol risk"},
    {name:"Idiosyncratic",pct:Math.round(idiosyncratic*0.35),col:"#00e5ff",signal:"SPECIFIC",desc:"Unique asset risk"},
  ];
  
  // Normalize to 100%
  var total=components.reduce(function(a,b){return a+b.pct;},0);
  components.forEach(function(c){c.pct=Math.round(c.pct/total*100);});
  
  return{totalVol:totalVol,systematic:systematic,idiosyncratic:idiosyncratic,components:components,
    riskBudgetUsed:Math.min(100,Math.round(totalVol/120*100)),
    riskScore:totalVol<30?20:totalVol<60?45:totalVol<90?65:totalVol<120?80:95};
}

// --- PORTFOLIO QUALITY RADAR DATA ---
function calcPortfolioQuality(ta, varc, dd, factors) {
  // 5 dimensions: Return, Risk(adj), Momentum, Diversification, Liquidity
  var returnScore=ta.valid?Math.min(100,Math.max(0,((ta.bull/(ta.bull+ta.bear+0.01))*100))):50;
  var riskScore=varc?Math.max(0,100-Math.abs(varc.cvar95)*200):50;
  var momentumScore=factors&&factors.valid?factors.factors.find(function(f){return f.name==="Momentum";}).score:50;
  var qualityScore=factors&&factors.valid?factors.factors.find(function(f){return f.name==="Quality";}).score:50;
  var liquidityScore=factors&&factors.valid?factors.factors.find(function(f){return f.name==="Liquidity";}).score:50;
  return[
    {label:"RETURN",value:Math.round(returnScore)},
    {label:"RISK ADJ",value:Math.round(riskScore)},
    {label:"MOMENTUM",value:Math.round(momentumScore)},
    {label:"QUALITY",value:Math.round(qualityScore)},
    {label:"LIQUIDITY",value:Math.round(liquidityScore)},
  ];
}

// --- SVG POLYGON RADAR CHART ---
function RadarChart(props){
  var data=props.data||[];
  var size=props.size||200;
  var cx=size/2,cy=size/2,r=size*0.36;
  if(!data.length)return null;
  var n=data.length;
  var col=props.col||"#00ff9d";
  
  // Build polygon points
  function getPoint(i,val){
    var angle=(i/n)*Math.PI*2-Math.PI/2;
    var radius=r*(val/100);
    return{x:cx+radius*Math.cos(angle),y:cy+radius*Math.sin(angle)};
  }
  function getAxisEnd(i){
    var angle=(i/n)*Math.PI*2-Math.PI/2;
    return{x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle)};
  }
  function getLabelPos(i){
    var angle=(i/n)*Math.PI*2-Math.PI/2;
    var labelR=r*1.28;
    return{x:cx+labelR*Math.cos(angle),y:cy+labelR*Math.sin(angle)};
  }
  
  var pts=data.map(function(_,i){return getPoint(i,data[i].value);});
  var polyStr=pts.map(function(p){return p.x+","+p.y;}).join(" ");
  
  // Grid circles at 25/50/75/100
  var gridLevels=[25,50,75,100];
  
  return(
    <svg width={size} height={size} viewBox={"0 0 "+size+" "+size} style={{display:"block"}}>
      {/* Grid circles */}
      {gridLevels.map(function(lv,i){
        return <circle key={i} cx={cx} cy={cy} r={r*(lv/100)} fill="none" stroke="#151530" strokeWidth={1}/>;
      })}
      {/* Axis lines */}
      {data.map(function(_,i){
        var end=getAxisEnd(i);
        return <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#1e1e42" strokeWidth={1}/>;
      })}
      {/* Data polygon */}
      <polygon points={polyStr} fill={col+"22"} stroke={col} strokeWidth={2} strokeLinejoin="round"/>
      {/* Data points */}
      {pts.map(function(p,i){return <circle key={i} cx={p.x} cy={p.y} r={3} fill={col}/>;}) }
      {/* Labels */}
      {data.map(function(d,i){
        var lp=getLabelPos(i);
        return <text key={i} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" fill="#4a5280" fontSize={8} fontFamily="inherit" fontWeight={600}>{d.label}</text>;
      })}
      {/* Value labels on polygon */}
      {pts.map(function(p,i){
        return <text key={i} x={p.x} y={p.y-6} textAnchor="middle" fill={col} fontSize={7} fontFamily="inherit" fontWeight={700}>{data[i].value}</text>;
      })}
    </svg>
  );
}

// --- NORMAL DISTRIBUTION CURVE (for tail risk) ---
function normalPDF(x, mean, std){
  return Math.exp(-0.5*Math.pow((x-mean)/std,2))/(std*Math.sqrt(2*Math.PI));
}
function buildDistributionCurve(returns){
  if(!returns||returns.length<10)return[];
  var m=mean(returns),s=stdDev(returns)||0.01;
  var mn=Math.min.apply(null,returns),mx=Math.max.apply(null,returns);
  var range=Math.max(mx-mn,s*6);
  var lo=m-range/2,hi=m+range/2;
  var steps=40,pts=[];
  for(var i=0;i<=steps;i++){
    var x=lo+(hi-lo)*i/steps;
    var normal=normalPDF(x,m,s);
    // Actual histogram
    var actual=returns.filter(function(r){return r>=x-range/steps/2&&r<x+range/steps/2;}).length/returns.length/(range/steps);
    pts.push({x:parseFloat((x*100).toFixed(2)),normal:parseFloat(normal.toFixed(4)),actual:parseFloat(actual.toFixed(4))});
  }
  return pts;
}

// BROWSER NOTIFICATIONS
function reqNotif(){if(typeof Notification!=="undefined"&&Notification.permission==="default")Notification.requestPermission();}
function sendNotif(title,body){if(typeof Notification!=="undefined"&&Notification.permission==="granted"){try{new Notification(title,{body:body});}catch(_){}}}

// CSV EXPORT
function exportCSV(rows){
  var hdr="Symbol,Qty,Entry,Live,Value,PnL,ROI%\n";
  var body=rows.map(function(r){return[r.sym,r.amount,r.buyPrice.toFixed(4),r.lp.toFixed(4),r.val.toFixed(2),r.pnl.toFixed(2),r.pnlPct.toFixed(2)].join(",");}).join("\n");
  var blob=new Blob([hdr+body],{type:"text/csv"});
  var url=URL.createObjectURL(blob);
  var a=document.createElement("a");a.href=url;a.download="portfolio.csv";a.click();
  URL.revokeObjectURL(url);
}

// MOBILE HOOK
function useMobile(){
  var [m,setM]=useState(window.innerWidth<768);
  useEffect(function(){
    function h(){setM(window.innerWidth<768);}
    window.addEventListener("resize",h);
    return function(){window.removeEventListener("resize",h);};
  },[]);
  return m;
}

// MICRO COMPONENTS
function Spin(props){var s=props.size||16;return <span style={{display:"inline-block",width:s,height:s,border:"2px solid "+BD,borderTop:"2px solid "+G,borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;}
function Skel(props){return <div style={{background:"linear-gradient(90deg,"+BD+","+BDL+","+BD+")",borderRadius:3,height:props.h||13,width:props.w||"75%",animation:"shimmer 1.5s infinite"}}/>;}
function Tag(props){var c=props.color||MT;return <span style={{background:c+"14",color:c,border:"1px solid "+c+"40",borderRadius:3,padding:"1px 7px",fontSize:8.5,fontWeight:700,letterSpacing:0.8,fontFamily:"inherit"}}>{props.label}</span>;}
function PBar(props){
  var pct=Math.min(Math.max(props.v||0,0),100),c=props.c,h=props.h||4;
  return <div style={{background:BD,borderRadius:2,height:h,overflow:"hidden"}}><div style={{width:pct+"%",height:"100%",background:"linear-gradient(90deg,"+c+"88,"+c+")",borderRadius:2,transition:"width 1.2s ease",boxShadow:"0 0 5px "+c+"44"}}/></div>;
}
function IRow(props){
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid "+BD}}>
      <span style={{color:MT,fontSize:9.5}}>{props.label}</span>
      <div style={{display:"flex",gap:7,alignItems:"center"}}>
        {props.tag&&<Tag label={props.tag} color={props.tc||MT}/>}
        <span style={{color:props.vc||TX,fontSize:10.5}}>{props.value}</span>
      </div>
    </div>
  );
}
function CTip(props){
  if(!props.active||!props.payload||!props.payload.length)return null;
  return(
    <div style={{background:S3,border:"1px solid "+BDL,borderRadius:5,padding:"7px 11px",fontSize:9.5,fontFamily:"inherit"}}>
      <div style={{color:MT,marginBottom:4}}>{props.label}</div>
      {props.payload.filter(function(p){return p.value!=null;}).map(function(p,i){
        return <div key={i} style={{display:"flex",gap:10,justifyContent:"space-between"}}><span style={{color:MT}}>{p.name}</span><span style={{color:p.color||TX,fontWeight:600}}>{typeof p.value==="number"?(Math.abs(p.value)>=100?fd(p.value,1):p.value.toFixed(4)):p.value}</span></div>;
      })}
    </div>
  );
}
function FGGauge(props){
  if(!props.value)return <div style={{height:80,display:"flex",alignItems:"center",justifyContent:"center"}}><Spin/></div>;
  var v=parseInt(props.value),a=-130+(v/100)*260;
  var gc=v<25?R:v<45?AM:v<55?"#cccc00":v<75?LM:G;
  var ang=(a-90)*Math.PI/180;
  var segs=[[-130,-78,R],[-78,-26,AM],[-26,0,"#aaaa00"],[0,52,LM],[52,130,G]];
  return(
    <div style={{textAlign:"center"}}>
      <svg width={130} height={88} viewBox="0 0 130 88">
        <path d="M 12 78 A 53 53 0 0 1 118 78" fill="none" stroke={BD} strokeWidth={8} strokeLinecap="round"/>
        {segs.map(function(seg,i){
          var r=53,cx=65,cy=78,ra=(seg[0]-90)*Math.PI/180,rb=(seg[1]-90)*Math.PI/180;
          return <path key={i} d={"M "+(cx+r*Math.cos(ra))+" "+(cy+r*Math.sin(ra))+" A "+r+" "+r+" 0 0 1 "+(cx+r*Math.cos(rb))+" "+(cy+r*Math.sin(rb))} fill="none" stroke={seg[2]} strokeWidth={8} strokeLinecap="butt" opacity={0.3}/>;
        })}
        <line x1={65} y1={78} x2={65+46*Math.cos(ang)} y2={78+46*Math.sin(ang)} stroke={gc} strokeWidth={2.5} strokeLinecap="round"/>
        <circle cx={65} cy={78} r={5} fill={gc}/>
        <text x={65} y={63} textAnchor="middle" fill={gc} fontSize={20} fontWeight={800} fontFamily="inherit">{v}</text>
        <text x={65} y={78} textAnchor="middle" fill={MT} fontSize={7} fontFamily="inherit">{(props.label||"").toUpperCase()}</text>
      </svg>
    </div>
  );
}

// PORTFOLIO PIE CHART
function PieChart(props){
  var slices=props.slices||[],sz=props.size||120;
  var total=slices.reduce(function(a,b){return a+b.value;},0);
  if(!total||slices.length===0)return null;
  var cx=sz/2,cy=sz/2,r=sz*0.36,ir=sz*0.21,startAng=-Math.PI/2,paths=[];
  slices.forEach(function(s){
    var angle=(s.value/total)*Math.PI*2;
    if(angle<0.01)return;
    var endAng=startAng+angle;
    var x1=cx+r*Math.cos(startAng),y1=cy+r*Math.sin(startAng);
    var x2=cx+r*Math.cos(endAng),y2=cy+r*Math.sin(endAng);
    var ix1=cx+ir*Math.cos(endAng),iy1=cy+ir*Math.sin(endAng);
    var ix2=cx+ir*Math.cos(startAng),iy2=cy+ir*Math.sin(startAng);
    var large=angle>Math.PI?1:0;
    paths.push({d:"M "+x1+" "+y1+" A "+r+" "+r+" 0 "+large+" 1 "+x2+" "+y2+" L "+ix1+" "+iy1+" A "+ir+" "+ir+" 0 "+large+" 0 "+ix2+" "+iy2+" Z",col:s.color,label:s.label,pct:(s.value/total*100).toFixed(1)});
    startAng=endAng;
  });
  return(
    <svg width={sz} height={sz} viewBox={"0 0 "+sz+" "+sz} style={{display:"block"}}>
      {paths.map(function(p,i){return <path key={i} d={p.d} fill={p.col} opacity={0.85} stroke={S2} strokeWidth={2}/>;}) }
    </svg>
  );
}

// CANDLESTICK SVG CHART
function CandleChart(props){
  var cd=props.candles||[],inds=props.inds||{};
  var chartH=props.h||240,dm=props.drawMode,onCk=props.onChartClick;
  var svgRef=useRef(null);
  var [hovered,setHovered]=useState(null);
  if(!cd.length)return <div style={{height:chartH,display:"flex",alignItems:"center",justifyContent:"center"}}><Spin size={24}/></div>;
  var VW=800,VH=chartH,PL=58,PR=6,PT=6,PB=22,CW=VW-PL-PR,CH=VH-PT-PB;
  var allH=cd.map(function(c){return c.high;}),allL=cd.map(function(c){return c.low;});
  var maxP=Math.max.apply(null,allH),minP=Math.min.apply(null,allL);
  var pad=(maxP-minP)*0.06;maxP+=pad;minP-=pad;var pR=maxP-minP;
  function py(v){return PT+CH-((v-minP)/pR)*CH;}
  function px(i){return PL+(i+0.5)*CW/cd.length;}
  var cw=Math.max(1.5,Math.min(12,CW/cd.length*0.65)),xInt=Math.max(1,Math.floor(cd.length/7));
  function buildPts(arr){if(!arr)return"";var pts=[];for(var i=0;i<cd.length;i++){if(arr[i]!=null)pts.push(px(i)+","+py(arr[i]));}return pts.join(" ");}
  var yTicks=[];for(var ti=0;ti<=5;ti++)yTicks.push(minP+(pR/5)*ti);
  function handleCk(e){
    if(!dm||!onCk||!svgRef.current)return;
    var rect=svgRef.current.getBoundingClientRect();
    onCk({vbX:(e.clientX-rect.left)/rect.width*VW,vbY:(e.clientY-rect.top)/rect.height*VH});
  }
  return(
    <svg ref={svgRef} viewBox={"0 0 "+VW+" "+VH} style={{width:"100%",height:chartH,display:"block",cursor:dm?"crosshair":"default"}} onClick={handleCk}
      onMouseMove={function(e){
        if(!svgRef.current)return;
        var rect=svgRef.current.getBoundingClientRect();
        var vbXpos=(e.clientX-rect.left)/rect.width*VW;
        var idx=Math.floor((vbXpos-PL)/CW*cd.length);
        if(idx>=0&&idx<cd.length)setHovered(idx);
        else setHovered(null);
      }}
      onMouseLeave={function(){setHovered(null);}}>
      {yTicks.map(function(tp,i){
        var yy=py(tp),lbl=tp>=1000?"$"+(tp/1000).toFixed(1)+"k":"$"+tp.toFixed(tp>=1?2:4);
        return <g key={i}><line x1={PL} y1={yy} x2={VW-PR} y2={yy} stroke={BD} strokeWidth={0.5}/><text x={PL-3} y={yy+3} textAnchor="end" fill={MT} fontSize={7} fontFamily="inherit">{lbl}</text></g>;
      })}
      {cd.map(function(c,i){return i%xInt!==0?null:<text key={i} x={px(i)} y={VH-4} textAnchor="middle" fill={MT} fontSize={6.5} fontFamily="inherit">{c.d}</text>;})}
      {inds.bbU&&<polyline points={buildPts(inds.bbU)} fill="none" stroke={MT} strokeWidth={0.8} strokeDasharray="3 2" opacity={0.6}/>}
      {inds.bbL&&<polyline points={buildPts(inds.bbL)} fill="none" stroke={MT} strokeWidth={0.8} strokeDasharray="3 2" opacity={0.6}/>}
      {inds.e20&&<polyline points={buildPts(inds.e20)} fill="none" stroke={B} strokeWidth={1.2} opacity={0.85}/>}
      {inds.e50&&<polyline points={buildPts(inds.e50)} fill="none" stroke={AM} strokeWidth={1.2} opacity={0.85}/>}
      {inds.e200&&<polyline points={buildPts(inds.e200)} fill="none" stroke={PU} strokeWidth={1.4} opacity={0.8}/>}
      {inds.vwap&&<polyline points={buildPts(inds.vwap)} fill="none" stroke={CY} strokeWidth={0.9} strokeDasharray="5 2" opacity={0.75}/>}
      {props.support!=null&&<line x1={PL} y1={py(props.support)} x2={VW-PR} y2={py(props.support)} stroke={G} strokeWidth={0.8} strokeDasharray="4 3" opacity={0.65}/>}
      {props.resistance!=null&&<line x1={PL} y1={py(props.resistance)} x2={VW-PR} y2={py(props.resistance)} stroke={R} strokeWidth={0.8} strokeDasharray="4 3" opacity={0.65}/>}
      {(props.trendlines||[]).map(function(tl,i){return <line key={i} x1={tl.x1} y1={tl.y1} x2={tl.x2} y2={tl.y2} stroke={AM} strokeWidth={1.8} opacity={0.9} strokeLinecap="round"/>;})}
      {cd.map(function(c,i){
        var x=px(i),bull=c.close>=c.open,col=bull?G:R;
        var oY=py(c.open),cY=py(c.close),hY=py(c.high),lY=py(c.low);
        var bodyTop=Math.min(oY,cY),bodyH=Math.max(1,Math.abs(oY-cY));
        return <g key={i}>
          <line x1={x} y1={hY} x2={x} y2={lY} stroke={col} strokeWidth={0.9}/>
          <rect x={x-cw/2} y={bodyTop} width={cw} height={bodyH} fill={bull?col+"20":col} stroke={col} strokeWidth={1} opacity={0.9}/>
        </g>;
      })}
      {hovered!=null&&hovered<cd.length&&(function(){
        var hc=cd[hovered],x=px(hovered),bull=hc.close>=hc.open,col=bull?G:R;
        var tipW=160,tipH=88,tipX=x+10>VW-tipW-10?x-tipW-8:x+8,tipY=PT+4;
        return <g>
          <line x1={x} y1={PT} x2={x} y2={VH-PB} stroke={MT} strokeWidth={0.6} strokeDasharray="2 2" opacity={0.6}/>
          <rect x={tipX} y={tipY} width={tipW} height={tipH} fill={S3} stroke={BDL} rx={4} opacity={0.97}/>
          <text x={tipX+8} y={tipY+14} fill={MT} fontSize={7} fontFamily="inherit">{hc.d}</text>
          <text x={tipX+8} y={tipY+28} fill={col} fontSize={7} fontFamily="inherit">{"OPEN: "+fpr(hc.open)}</text>
          <text x={tipX+8} y={tipY+41} fill={G} fontSize={7} fontFamily="inherit">{"HIGH: "+fpr(hc.high)}</text>
          <text x={tipX+8} y={tipY+54} fill={R} fontSize={7} fontFamily="inherit">{"LOW:  "+fpr(hc.low)}</text>
          <text x={tipX+8} y={tipY+67} fill={col} fontSize={7} fontFamily="inherit" fontWeight="bold">{"CLOSE:"+fpr(hc.close)}</text>
          <text x={tipX+8} y={tipY+80} fill={B} fontSize={7} fontFamily="inherit">{"VOL:  "+fb(hc.vol)}</text>
        </g>;
      })()}
    </svg>
  );
}

// MAIN APP
export default function App(){
  var isMobile=useMobile();
  var [tab,setTab]=useState("dash");
  var [nav,setNav]=useState(false);
  var [coins,setCoins]=useState([]);
  var [glData,setGlData]=useState(null);
  var [fg,setFg]=useState(null);
  var [loadDash,setLoadDash]=useState(true);
  var [demo,setDemo]=useState(false);

  // WATCHLIST
  var [watchlist,setWatchlist]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_wl")||'["bitcoin","ethereum","solana"]');}catch(_){return["bitcoin","ethereum","solana"];}});

  // ALERTS
  var [alerts,setAlerts]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_al")||"[]");}catch(_){return[];}});
  var [alertForm,setAlertForm]=useState({coinId:"bitcoin",targetPrice:"",dir:"above"});
  var [toasts,setToasts]=useState([]);
  function saveAlerts(arr){setAlerts(arr);try{localStorage.setItem("sx_al",JSON.stringify(arr));}catch(_){}}

  // NEWS
  var [news,setNews]=useState([]);
  var [newsLoad,setNewsLoad]=useState(false);
  var [newsCoin,setNewsCoin]=useState(COINS[0]);
  var [newsFilter,setNewsFilter]=useState("all");

  // MARKET SELECTOR: crypto | forex | stocks
  var [market,setMarket]=useState("crypto");
  // Active asset (coin for crypto, forex pair, or stock)
  var [fxAsset,setFxAsset]=useState(FOREX[0]);
  var [stAsset,setStAsset]=useState(STOCKS[0]);
  var [fxQuote,setFxQuote]=useState({});   // live quotes keyed by id
  var [stQuote,setStQuote]=useState({});
  var [fxFilter,setFxFilter]=useState("all"); // all | major | india | commodity
  var [stFilter,setStFilter]=useState("all"); // all | Tech | Finance | ETF etc

  // ANALYZER
  var [coin,setCoin]=useState(COINS[0]);
  var [tf,setTf]=useState(TF[4]); // default 4H
  var [candles,setCandles]=useState([]);
  var [ta,setTa]=useState({valid:false});
  var [taShort,setTaShort]=useState({valid:false});
  var [loadChart,setLoadChart]=useState(false);
  var [chartErr,setChartErr]=useState(null);
  var [subData,setSubData]=useState([]);
  var [zoomStart,setZoomStart]=useState(0);
  var [zoomEnd,setZoomEnd]=useState(null);
  var [drawMode,setDrawMode]=useState(false);
  var [trendlines,setTrendlines]=useState([]);
  var [pendingPt,setPendingPt]=useState(null);

  // AI ANALYZER
  var [analysis,setAnalysis]=useState(null);
  var [prevAnalysis,setPrevAnalysis]=useState(null);
  var [confHist,setConfHist]=useState([]);
  var [aiLoad,setAiLoad]=useState(false);
  var [aiErr,setAiErr]=useState(null);
  var [sigHist,setSigHist]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_h")||"[]");}catch(_){return[];}});

  // TIER 2: SCANNER
  var [scanTf,setScanTf]=useState(TF[4]); // 4H default
  var [scanResults,setScanResults]=useState([]);
  var [scanLoading,setScanLoading]=useState(false);
  var [scanSort,setScanSort]=useState("bullScore"); // bullScore | bearScore | signal

  // TIER 2: CORRELATION
  var [corrData,setCorrData]=useState(null);
  var [corrLoading,setCorrLoading]=useState(false);
  var [corrTf,setCorrTf]=useState(TF[5]); // 1D default

  // TIER 2: AI JOURNAL
  var [journal,setJournal]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_journal")||"[]");}catch(_){return[];}});
  var [jForm,setJForm]=useState({coin:"BTC",entry:"",exit:"",size:"",date:"",direction:"LONG",notes:"",pnl:""});
  var [jAiLoad,setJAiLoad]=useState(false);
  var [jAiResult,setJAiResult]=useState(null);
  var [jAiErr,setJAiErr]=useState(null);
  var [jSelected,setJSelected]=useState(null);

  // BACKTEST
  var [btCoin,setBtCoin]=useState(COINS[0]);
  var [btStrat,setBtStrat]=useState("COMBINED");
  var [btResult,setBtResult]=useState(null);
  var [btLoading,setBtLoading]=useState(false);

  // PORTFOLIO
  var [portfolio,setPortfolio]=useState([
    {id:"bitcoin",sym:"BTC",amount:0.5,buyPrice:42000},
    {id:"ethereum",sym:"ETH",amount:3,buyPrice:2100},
    {id:"solana",sym:"SOL",amount:20,buyPrice:95},
  ]);
  var [newPos,setNewPos]=useState({coinId:"bitcoin",amount:"",buyPrice:""});

  // INDIA / COMMODITY / STOCKS market state
  var [indiaAsset,setIndiaAsset]=useState(INDIA_ASSETS[0]);
  var [indiaFilter,setIndiaFilter]=useState("all");
  var [commAsset,setCommAsset]=useState(COMMODITIES[0]);
  var [commFilter,setCommFilter]=useState("all");
  var [usStockAsset,setUsStockAsset]=useState(US_STOCKS.find(function(s){return s.id==="AAPL";})||US_STOCKS[0]);
  var [usStockFilter,setUsStockFilter]=useState("all");
  var [indiaQuote,setIndiaQuote]=useState({});
  var [commQuote,setCommQuote]=useState({});

  // OPTIONS CHAIN
  var [optAsset,setOptAsset]=useState(INDIA_ASSETS[0]); // default Nifty
  var [optExpiry,setOptExpiry]=useState(28); // days to expiry
  var [optIV,setOptIV]=useState(0.18);
  var [optChain,setOptChain]=useState([]);
  var [optLoading,setOptLoading]=useState(false);
  var [optSpot,setOptSpot]=useState(22480);
  var [optSelected,setOptSelected]=useState(null); // selected option for trade
  var [optLotSize,setOptLotSize]=useState(50); // Nifty lot = 50

  // CRISIS PREDICTOR
  var [crisisLoading,setCrisisLoading]=useState(false);
  var [crisisResult,setCrisisResult]=useState(null);
  var [crisisHistory,setCrisisHistory]=useState([]);

  // GTT ORDERS (Zerodha feature)
  var [gttOrders,setGttOrders]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_gtt")||"[]");}catch(_){return[];}});
  var [gttForm,setGttForm]=useState({sym:"NIFTY",triggerPrice:"",qty:1,limitPrice:"",type:"BUY"});

  // BASKET ORDERS (Zerodha feature)
  var [baskets,setBaskets]=useState(function(){try{return JSON.parse(localStorage.getItem("sx_baskets")||"[]");}catch(_){return[];}});
  var [basketName,setBasketName]=useState("My Basket");
  var [basketOrders,setBasketOrders]=useState([]);
  var [basketTab,setBasketTab]=useState("create");

  // MARGIN CALCULATOR
  var [marginAsset,setMarginAsset]=useState("NIFTY");
  var [marginPrice,setMarginPrice]=useState(22480);
  var [marginQty,setMarginQty]=useState(1);
  var [marginLots,setMarginLots]=useState(1);
  var [marginLotSize,setMarginLotSize]=useState(50);
  var [marginLeverage,setMarginLeverage]=useState(5);
  var [marginType,setMarginType]=useState("FUTURES");

  // P&L CALCULATOR  
  var [pnlEntry,setPnlEntry]=useState("");
  var [pnlExit,setPnlExit]=useState("");
  var [pnlQty,setPnlQty]=useState(1);
  var [pnlLotSize,setPnlLotSize]=useState(50);
  var [pnlDir,setPnlDir]=useState("LONG");

  // MARKET DEPTH (level 2) -- simulated
  var [depthAsset,setDepthAsset]=useState("NIFTY");

  // RISK LAB STATE
  var [rlCoin,setRlCoin]=useState(COINS[0]);
  var [rlCandles,setRlCandles]=useState([]);
  var [rlLoading,setRlLoading]=useState(false);
  var [rlTab,setRlTab]=useState("overview"); // overview | factor | var | drawdown | regime | decomp
  var [rlVaR,setRlVaR]=useState(null);
  var [rlDD,setRlDD]=useState(null);
  var [rlFactors,setRlFactors]=useState(null);
  var [rlRegime,setRlRegime]=useState(null);
  var [rlDecomp,setRlDecomp]=useState(null);
  var [rlQuality,setRlQuality]=useState(null);
  var [rlDist,setRlDist]=useState([]);
  var [rlAllCandles,setRlAllCandles]=useState({});

  // HISTORY
  var [histFilter,setHistFilter]=useState("ALL");
  var [histCoin,setHistCoin]=useState("ALL");

  // TIER 3: TELEGRAM
  var [tgBotToken,setTgBotToken]=useState(function(){try{return localStorage.getItem("sx_tg_token")||"";}catch(_){return"";}});
  var [tgChatId,setTgChatId]=useState(function(){try{return localStorage.getItem("sx_tg_chat")||"";}catch(_){return"";}});
  var [tgEnabled,setTgEnabled]=useState(false);
  var [tgTest,setTgTest]=useState("");
  var [tgSending,setTgSending]=useState(false);
  function saveTgCreds(tok,cid){
    setTgBotToken(tok);setTgChatId(cid);
    try{localStorage.setItem("sx_tg_token",tok);localStorage.setItem("sx_tg_chat",cid);}catch(_){}
  }

  // TIER 3: SOCIAL SIGNALS
  var [socialData,setSocialData]=useState({});
  var [socialLoading,setSocialLoading]=useState(false);
  var [socialCoin,setSocialCoin]=useState(COINS[0]);

  // TIER 3: WHALE ALERTS
  var [whales,setWhales]=useState([]);
  var [whaleLoading,setWhaleLoading]=useState(false);
  var [whaleMin,setWhaleMin]=useState(5000000);
  var [whaleFilter,setWhaleFilter]=useState("all");

  // TIER 3: PAPER TRADING
  var [paper,setPaper]=useState(function(){try{var s=localStorage.getItem("sx_paper");return s?JSON.parse(s):createPaperAccount();}catch(_){return createPaperAccount();}});
  var [paperCoin,setPaperCoin]=useState(COINS[0]);
  var [paperTab,setPaperTab]=useState("trade"); // trade | orders | positions | bots | history
  // Order form state
  var [orderType,setOrderType]=useState("MARKET"); // MARKET LIMIT STOP STOP_LIMIT OCO TRAILING
  var [orderDir,setOrderDir]=useState("LONG");
  var [orderLeverage,setOrderLeverage]=useState(1);
  var [orderMarginPct,setOrderMarginPct]=useState(10); // % of cash to use
  var [orderSL,setOrderSL]=useState(5);
  var [orderTP,setOrderTP]=useState(10);
  var [orderTrail,setOrderTrail]=useState(3);
  var [orderTrigger,setOrderTrigger]=useState(""); // limit/stop price
  var [orderLimit,setOrderLimit]=useState("");    // limit price for stop-limit
  var [orderTrigger2,setOrderTrigger2]=useState(""); // OCO second trigger
  // DCA bot form
  var [dcaCoin,setDcaCoin]=useState(COINS[0]);
  var [dcaUsd,setDcaUsd]=useState(100);
  var [dcaDrop,setDcaDrop]=useState(3);
  var [dcaInterval,setDcaInterval]=useState(60); // minutes
  var [dcaMaxBuys,setDcaMaxBuys]=useState(5);
  // Grid bot form
  var [gridCoin,setGridCoin]=useState(COINS[0]);
  var [gridLow,setGridLow]=useState("");
  var [gridHigh,setGridHigh]=useState("");
  var [gridCount,setGridCount]=useState(5);
  var [gridUsdPerGrid,setGridUsdPerGrid]=useState(100);
  function savePaper(acc){setPaper(acc);try{localStorage.setItem("sx_paper",JSON.stringify(acc));}catch(_){}}

  // CHAT
  var [msgs,setMsgs]=useState([{role:"assistant",content:"Signalix Pro 4 online. Telegram alerts, social signals, on-chain whale data, paper trading all active. Ask anything."}]);
  var [chatIn,setChatIn]=useState("");
  var [chatLoad,setChatLoad]=useState(false);
  var chatRef=useRef(null);

  // INIT
  useEffect(function(){reqNotif();},[]);

  // LOAD DASHBOARD
  var loadDashFn=useCallback(async function(){
    setLoadDash(true);setDemo(false);
    var usedMock=false;
    try{
      var ids=COINS.map(function(c){return c.id;}).join(",");
      var results=await Promise.allSettled([
        apiFetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids="+ids+"&order=market_cap_desc&sparkline=false&price_change_percentage=7d",5*60000),
        apiFetch("https://api.alternative.me/fng/",10*60000),
        apiFetch("https://api.coingecko.com/api/v3/global",5*60000),
      ]);
      if(results[0].status==="fulfilled"&&Array.isArray(results[0].value)&&results[0].value.length>0){setCoins(results[0].value);}
      else{setCoins(getMockCoins());usedMock=true;}
      if(results[1].status==="fulfilled"&&results[1].value&&results[1].value.data&&results[1].value.data[0]){setFg(results[1].value.data[0]);}
      else{setFg({value:"52",value_classification:"Neutral"});}
      if(results[2].status==="fulfilled"&&results[2].value&&results[2].value.data){setGlData(results[2].value.data);}
      else{setGlData({total_market_cap:{usd:2.31e12},total_volume:{usd:8.4e10},market_cap_percentage:{btc:54.2,eth:8.3},market_cap_change_percentage_24h_usd:0.9,active_cryptocurrencies:13450});usedMock=true;}
    }catch(_){
      setCoins(getMockCoins());setFg({value:"52",value_classification:"Neutral"});
      setGlData({total_market_cap:{usd:2.31e12},total_volume:{usd:8.4e10},market_cap_percentage:{btc:54.2,eth:8.3},market_cap_change_percentage_24h_usd:0.9,active_cryptocurrencies:13450});
      usedMock=true;
    }
    if(usedMock)setDemo(true);
    setLoadDash(false);
  },[]);
  useEffect(function(){loadDashFn();},[]);

  // ALERT CHECKER
  useEffect(function(){
    if(!alerts.length||!coins.length)return;
    var timer=setInterval(function(){
      var fired=[],remain=[];
      alerts.forEach(function(al){
        var c=coins.find(function(x){return x.id===al.coinId;});
        if(!c){remain.push(al);return;}
        var hit=al.dir==="above"?c.current_price>=al.targetPrice:c.current_price<=al.targetPrice;
        if(hit){fired.push(Object.assign({},al,{hitPrice:c.current_price}));sendNotif("Signalix Alert: "+al.sym,al.sym+" crossed "+al.dir+" "+fpr(al.targetPrice));}
        else remain.push(al);
      });
      if(fired.length){setToasts(function(p){return p.concat(fired);});saveAlerts(remain);}
    },30000);
    return function(){clearInterval(timer);};
  },[alerts,coins]);

  // NEWS
  var loadNews=useCallback(async function(c){
    setNewsLoad(true);
    var nc=c||newsCoin;
    var result=await fetchNews(nc.sym);
    setNews(result);setNewsLoad(false);
  },[newsCoin]);
  useEffect(function(){
    if(tab==="news"){
      loadNews();
      var t=setInterval(function(){loadNews();},15*60000);
      return function(){clearInterval(t);};
    }
  },[tab,newsCoin]);

  // WATCHLIST
  function toggleWL(coinId){
    var nw=watchlist.includes(coinId)?watchlist.filter(function(x){return x!==coinId;}):watchlist.concat([coinId]);
    setWatchlist(nw);try{localStorage.setItem("sx_wl",JSON.stringify(nw));}catch(_){}
  }

  // LOAD CHART (now supports all 6 TFs via Binance)
  // Active asset based on current market
  var activeAsset = market==="crypto" ? coin : market==="forex" ? fxAsset : stAsset;

  // Load quotes for all forex/stock assets when market tab changes
  useEffect(function(){
    if(tab!=="analyze"&&tab!=="markets") return;
    if(market==="forex"){
      FOREX.slice(0,6).forEach(function(f){
        fetchTdQuote(f.tdSym).then(function(q){if(q)setFxQuote(function(prev){var n=Object.assign({},prev);n[f.id]=q;return n;});});
      });
    }
    if(market==="stocks"){
      STOCKS.slice(0,8).forEach(function(s){
        fetchTdQuote(s.tdSym).then(function(q){if(q)setStQuote(function(prev){var n=Object.assign({},prev);n[s.id]=q;return n;});});
      });
    }
  },[tab,market]);

  var loadChartFn=useCallback(async function(){
    if(tab!=="analyze")return;
    setLoadChart(true);setChartErr(null);setAnalysis(null);setAiErr(null);
    setZoomStart(0);setZoomEnd(null);setTrendlines([]);setPendingPt(null);
    var asset=activeAsset;
    var cd;
    try{
      cd=await fetchCandles(asset,tf,market);
      if(!cd||cd.length<20)throw new Error("low");
    }catch(_){
      if(market==="crypto") cd=getMockCandles(asset.id,tf);
      else if(market==="forex") cd=getMockTdCandles(asset.id,tf,FOREX_MOCK,FOREX_CHG);
      else cd=getMockTdCandles(asset.id,tf,STOCKS_MOCK,STOCKS_CHG);
      setDemo(true);
    }
    var shortTf=tf.id==="1m"?TF[0]:TF[2];
    var sc2;
    try{sc2=await fetchCandles(asset,shortTf,market);}
    catch(_){
      if(market==="crypto") sc2=getMockCandles(asset.id,shortTf);
      else if(market==="forex") sc2=getMockTdCandles(asset.id,shortTf,FOREX_MOCK,FOREX_CHG);
      else sc2=getMockTdCandles(asset.id,shortTf,STOCKS_MOCK,STOCKS_CHG);
    }
    var prices=cd.map(function(c){return c.close;});
    var vols=cd.map(function(c){return c.vol;});
    var taRes=runTA(prices,vols);
    var sp=sc2.map(function(c){return c.close;}),sv=sc2.map(function(c){return c.vol;});
    setCandles(cd);setTa(taRes);setTaShort(runTA(sp,sv));
    var A=taRes.arrays||{};
    setSubData(prices.map(function(p,i){
      return{d:cd[i].d,rsi:A.rsiA?A.rsiA[i]:null,macd:A.macdL?A.macdL[i]:null,sig:A.macdS?A.macdS[i]:null,hist:A.macdH?A.macdH[i]:null,wr:A.wrA?A.wrA[i]:null,cci:A.ccA?A.ccA[i]:null,mfi:A.mfiA?A.mfiA[i]:null,vol:(vols[i]||0)/1e9};
    }));
    setLoadChart(false);
  },[activeAsset,tf,tab,market]);
  useEffect(function(){loadChartFn();},[activeAsset,tf,tab,market]);

  // TIER 2: MULTI-COIN SCANNER
  var runScanner=useCallback(async function(){
    setScanLoading(true);setScanResults([]);
    var results=[];
    for(var i=0;i<COINS.length;i++){
      var c=COINS[i];
      var cd2;
      try{cd2=await fetchBinance(c.id,scanTf);if(!cd2||cd2.length<20)throw new Error("low");}
      catch(_){cd2=getMockCandles(c.id,scanTf);}
      var prices=cd2.map(function(k){return k.close;});
      var vols=cd2.map(function(k){return k.vol;});
      var taRes=runTA(prices,vols);
      var total=taRes.bull+taRes.bear||1;
      var bullScore=(taRes.bull/total)*100;
      var bearScore=(taRes.bear/total)*100;
      var signal=bullScore>=67?"BUY":bearScore>=67?"SELL":"HOLD";
      var livePrice=null;
      var liveCoin=coins.find(function(x){return x.id===c.id;});
      if(liveCoin)livePrice=liveCoin.current_price;
      results.push({
        coin:c,ta:taRes,bullScore:bullScore,bearScore:bearScore,signal:signal,
        price:livePrice||taRes.price,
        ch24:liveCoin?liveCoin.price_change_percentage_24h:null,
        rsi:taRes.rsi,macdH:taRes.macdH,trend:taRes.trend,
        emaSignal:(taRes.e20||0)>(taRes.e50||0)?"GOLDEN":"DEATH",
        sarBull:taRes.sarBull,
      });
    }
    setScanResults(results);setScanLoading(false);
  },[scanTf,coins]);
  useEffect(function(){
    if(tab==="scanner"){
      runScanner();
      var t=setInterval(function(){if(tab==="scanner")runScanner();},5*60000);
      return function(){clearInterval(t);};
    }
  },[tab,scanTf]);

  // TIER 2: CORRELATION MATRIX
  var runCorrelation=useCallback(async function(){
    setCorrLoading(true);setCorrData(null);
    var pricesBySymbol={};
    for(var i=0;i<COINS.length;i++){
      var c=COINS[i];
      try{
        var cd3=await fetchBinance(c.id,corrTf);
        pricesBySymbol[c.sym]=cd3.map(function(k){return k.close;});
      }catch(_){
        var mock=getMockCandles(c.id,corrTf);
        pricesBySymbol[c.sym]=mock.map(function(k){return k.close;});
      }
    }
    // compute pairwise Pearson on daily returns
    var syms=COINS.map(function(c){return c.sym;});
    var matrix={};
    for(var ii=0;ii<syms.length;ii++){
      matrix[syms[ii]]={};
      for(var jj=0;jj<syms.length;jj++){
        if(ii===jj){matrix[syms[ii]][syms[jj]]=1;continue;}
        var pa=pricesBySymbol[syms[ii]],pb=pricesBySymbol[syms[jj]];
        // use price returns for correlation
        var ra=[],rb=[];
        var mn=Math.min(pa.length,pb.length);
        for(var k=1;k<mn;k++){
          if(pa[pa.length-mn+k-1]>0&&pb[pb.length-mn+k-1]>0){
            ra.push((pa[pa.length-mn+k]-pa[pa.length-mn+k-1])/pa[pa.length-mn+k-1]);
            rb.push((pb[pb.length-mn+k]-pb[pb.length-mn+k-1])/pb[pb.length-mn+k-1]);
          }
        }
        matrix[syms[ii]][syms[jj]]=parseFloat(pearson(ra,rb).toFixed(3));
      }
    }
    setCorrData({matrix:matrix,syms:syms});
    setCorrLoading(false);
  },[corrTf]);
  useEffect(function(){if(tab==="scanner")runCorrelation();},[tab,corrTf]);

  // TIER 2: AI TRADING JOURNAL -- AI review
  var reviewTrade=useCallback(async function(entry){
    setJAiLoad(true);setJAiErr(null);setJAiResult(null);
    try{
      var prompt="You are a trading coach reviewing this trade log. Provide specific, data-driven feedback.\n\n"+
        "TRADE DETAILS:\n"+
        "Coin: "+entry.coin+"\n"+
        "Direction: "+entry.direction+"\n"+
        "Entry Price: "+entry.entry+"\n"+
        "Exit Price: "+entry.exit+"\n"+
        "Position Size: "+entry.size+" (units or %)\n"+
        "Date: "+entry.date+"\n"+
        "Reported P&L: "+entry.pnl+"\n"+
        "Trader Notes: "+entry.notes+"\n\n"+
        "Calculate: actual P&L% = "+(entry.exit&&entry.entry?(((parseFloat(entry.exit)-parseFloat(entry.entry))/parseFloat(entry.entry))*100*(entry.direction==="LONG"?1:-1)).toFixed(3)+"% "+((((parseFloat(entry.exit)-parseFloat(entry.entry))/parseFloat(entry.entry))*100*(entry.direction==="LONG"?1:-1))>0?"WIN":"LOSS"):"unknown")+"\n\n"+
        "Return ONLY valid JSON:\n"+
        '{"verdict":"WIN" or "LOSS" or "BREAK_EVEN","actualPnlPct":number,"riskManagement":"POOR" or "OK" or "GOOD" or "EXCELLENT","entryQuality":"POOR" or "OK" or "GOOD" or "EXCELLENT","exitQuality":"POOR" or "OK" or "GOOD" or "EXCELLENT","overallGrade":"A" or "B" or "C" or "D","strengths":["s1","s2"],"improvements":["i1","i2","i3"],"mistakes":["m1"],"lesson":"key 1-sentence lesson","detailedFeedback":"3-4 sentences of specific, actionable feedback citing the actual numbers","riskRewardActual":number,"wouldRetake":true or false,"wouldRetakeReason":"1 sentence"}';
      var res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:prompt}]})});
      if(!res.ok)throw new Error("AI "+res.status);
      var d=await res.json();
      var result=parseJSON(d.content&&d.content[0]?d.content[0].text:"");
      setJAiResult(result);
      // update journal entry with AI feedback
      var updated=journal.map(function(j,i){return i===jSelected?Object.assign({},j,{aiReview:result}):j;});
      setJournal(updated);try{localStorage.setItem("sx_journal",JSON.stringify(updated));}catch(_){}
    }catch(e){setJAiErr(e.message||"Review failed");}
    setJAiLoad(false);
  },[journal,jSelected]);

  function saveJournalEntry(){
    if(!jForm.coin||!jForm.entry||!jForm.exit)return;
    var entry=Object.assign({},jForm,{id:Date.now(),ts:Date.now()});
    var updated=[entry].concat(journal).slice(0,50);
    setJournal(updated);try{localStorage.setItem("sx_journal",JSON.stringify(updated));}catch(_){}
    setJForm({coin:"BTC",entry:"",exit:"",size:"",date:"",direction:"LONG",notes:"",pnl:""});
  }

  // AI ANALYSIS
  var doAnalysis=useCallback(async function(){
    if(aiLoad||candles.length<20)return;
    if(analysis)setPrevAnalysis(analysis);
    setAiLoad(true);setAiErr(null);
    try{
      var mkt=coins.find(function(c){return c.id===coin.id;});
      var prices=candles.map(function(c){return c.close;});
      var px=ta.price;
      var mtfOK=(taShort.bull>taShort.bear)===(ta.bull>ta.bear);
      var assetName=market==="crypto"?coin.name:market==="forex"?fxAsset.name:stAsset.name;
      var assetSym=market==="crypto"?coin.sym:market==="forex"?fxAsset.sym:stAsset.sym;
      var assetClass=market==="crypto"?"Cryptocurrency":market==="forex"?"Forex/FX Pair":"US Equity";
      var prompt="Analyze "+assetName+" ("+assetSym+") ["+assetClass+"] on "+tf.label+" timeframe. Return ONLY valid JSON.\n"+
        "PRICE=$"+(px?px.toFixed(4):"?")+" 24h="+(mkt?(mkt.price_change_percentage_24h||0).toFixed(3):"?")+"% TF="+tf.label+"\n"+
        "RSI="+(ta.rsi?ta.rsi.toFixed(2):"?")+" MACDhist="+(ta.macdH?ta.macdH.toFixed(5):"?")+" EMA20=$"+(ta.e20?ta.e20.toFixed(4):"?")+" EMA50=$"+(ta.e50?ta.e50.toFixed(4):"?")+"\n"+
        "SAR="+(ta.sarBull?"bull":"bear")+" VWAP=$"+(ta.vwap?ta.vwap.toFixed(4):"?")+" BBW="+(ta.bbW?ta.bbW.toFixed(2):"?")+"% ATR=$"+(ta.atr?ta.atr.toFixed(4):"?")+"\n"+
        "Support=$"+(ta.support?ta.support.toFixed(4):"?")+" Resistance=$"+(ta.resistance?ta.resistance.toFixed(4):"?")+" Trend="+ta.trend+"\n"+
        "Consensus: bull="+ta.bull+" bear="+ta.bear+" MTF="+(mtfOK?"ALIGNED":"DIVERGING")+"\n"+
        "FearGreed="+(fg?fg.value:"?")+" BTCdom="+(glData&&glData.market_cap_percentage?glData.market_cap_percentage.btc.toFixed(1):"?")+"%\n"+
        "Recent8: "+prices.slice(-8).map(function(p,i){return "T-"+(7-i)+"=$"+p.toFixed(2);}).join(" ")+"\n\n"+
        'Return ONLY JSON: {"signal":"BUY","confidence":70,"signalQuality":"B","timeframe":"2-4 days","scenarios":{"bearish":{"price":0,"probability":25,"trigger":"desc"},"base":{"price":0,"probability":50,"trigger":"desc"},"bullish":{"price":0,"probability":25,"trigger":"desc"}},"entryZone":{"low":0,"high":0},"stopLoss":0,"takeProfit1":0,"takeProfit2":0,"riskReward":2.0,"marketPhase":"MARKUP","trendStrength":"MODERATE","patterns":["p1"],"keyFactors":["f1","f2","f3","f4","f5"],"risks":["r1","r2","r3"],"summary":"4 sentence analysis.","shortTermBias":"24-48h.","mediumTermBias":"1-2 week.","scorecard":{"trend":60,"momentum":55,"volume":50,"volatility":45,"sentiment":60},"tradeSetup":"setup."}';
      var res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:prompt}]})});
      if(!res.ok)throw new Error("AI "+res.status);
      var d=await res.json();
      var result=parseJSON(d.content&&d.content[0]?d.content[0].text:"");
      setAnalysis(result);
      setConfHist(function(p){return p.concat([result.confidence]).slice(-6);});
      var entry={coin:assetSym,market:assetClass,signal:result.signal,confidence:result.confidence,quality:result.signalQuality,price:ta.price,tf:tf.label,ts:Date.now(),outcome:null};
      var nh=[entry].concat(sigHist).slice(0,30);
      setSigHist(nh);try{localStorage.setItem("sx_h",JSON.stringify(nh));}catch(_){}
    }catch(e){setAiErr(e.message||"Analysis failed");}
    setAiLoad(false);
  },[aiLoad,candles,ta,taShort,coin,tf,coins,fg,glData,sigHist,analysis]);

  function markOutcome(idx,outcome){
    var nh=sigHist.map(function(s,i){return i===idx?Object.assign({},s,{outcome:outcome}):s;});
    setSigHist(nh);try{localStorage.setItem("sx_h",JSON.stringify(nh));}catch(_){}
  }

  // BACKTEST
  var runBT=useCallback(async function(){
    setBtLoading(true);
    var cd4;
    try{cd4=await fetchBinanceForBacktest(btCoin.id);if(!cd4||cd4.length<30)throw new Error("low");}
    catch(_){cd4=getMockCandles(btCoin.id,{id:"1d",interval:"1d",limit:120,intraday:false});setDemo(true);}
    var res=runBacktest(cd4,btStrat);
    setBtResult(res);setBtLoading(false);
  },[btCoin,btStrat]);
  useEffect(function(){if(tab==="backtest")runBT();},[tab,btCoin,btStrat]);

  // CHAT
  useEffect(function(){if(chatRef.current)chatRef.current.scrollTop=chatRef.current.scrollHeight;},[msgs]);
  var sendChat=async function(){
    if(!chatIn.trim()||chatLoad)return;
    var msg={role:"user",content:chatIn.trim()};
    setMsgs(function(p){return p.concat([msg]);});setChatIn("");setChatLoad(true);
    var prStr=coins.slice(0,6).map(function(c){return(c.symbol||"").toUpperCase()+" "+fpr(c.current_price)+" ("+fp(c.price_change_percentage_24h)+")";}).join(", ");
    var sys="You are Signalix Pro AI, expert crypto analyst. LIVE: F&G="+(fg?fg.value:"?")+" BTCDom="+(glData&&glData.market_cap_percentage?glData.market_cap_percentage.btc.toFixed(1):"?")+"%. Prices: "+prStr+". Be precise. Educational only.";
    try{
      var allMsgs=msgs.concat([msg]).map(function(m){return{role:m.role,content:m.content};});
      var r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:sys,messages:allMsgs})});
      var d=await r.json();
      setMsgs(function(p){return p.concat([{role:"assistant",content:d.content&&d.content[0]?d.content[0].text:"Error."}]);});
    }catch(_){setMsgs(function(p){return p.concat([{role:"assistant",content:"Connection error."}]);});}
    setChatLoad(false);
  };

  // TIER 3: TELEGRAM -- Grade A signal from manual analysis
  useEffect(function(){
    if(!tgEnabled||!tgBotToken||!tgChatId||!analysis)return;
    if(analysis.signalQuality==="A"&&!analysis._tgSent){
      var msg=buildTelegramSignalMsg(coin.sym,analysis.signal,analysis.confidence,analysis.signalQuality,fpr(ta.price),tf.label);
      sendTelegramMessage(tgBotToken,tgChatId,msg).then(function(ok){
        if(ok)setAnalysis(function(a){return Object.assign({},a,{_tgSent:true});});
      });
    }
  },[analysis,tgEnabled,tgBotToken,tgChatId]);

  // TIER 3: TELEGRAM -- auto watchlist scanner every 10 min
  useEffect(function(){
    if(!tgEnabled||!tgBotToken||!tgChatId||!watchlist.length)return;
    var scanWatchlist=async function(){
      var scanTfLocal=TF[4]; // 4H
      for(var i=0;i<watchlist.length;i++){
        var wid=watchlist[i];
        var wcoin=COINS.find(function(c){return c.id===wid;});
        if(!wcoin)continue;
        try{
          var cd=await fetchBinance(wid,scanTfLocal);
          if(!cd||cd.length<20)continue;
          var prices=cd.map(function(c){return c.close;});
          var vols=cd.map(function(c){return c.vol;});
          var taRes=runTA(prices,vols);
          var total=taRes.bull+taRes.bear||1;
          var bullPct=(taRes.bull/total)*100;
          if(bullPct>=75||bullPct<=25){
            var sig=bullPct>=75?"BUY":"SELL";
            var grade=bullPct>=83?"A":bullPct>=75?"B":"B";
            if(grade==="A"){
              var msg=buildTelegramSignalMsg(wcoin.sym,sig,Math.round(bullPct),grade,fpr(taRes.price),"4H AUTO-SCAN");
              await sendTelegramMessage(tgBotToken,tgChatId,msg);
              await new Promise(function(r){setTimeout(r,1000);});
            }
          }
        }catch(_){}
      }
    };
    var timer=setInterval(scanWatchlist,10*60000);
    return function(){clearInterval(timer);};
  },[tgEnabled,tgBotToken,tgChatId,watchlist]);

  var tgTestSend=async function(){
    if(!tgBotToken||!tgChatId){setTgTest("Enter bot token and chat ID first");return;}
    setTgSending(true);setTgTest("");
    var ok=await sendTelegramMessage(tgBotToken,tgChatId,"<b>SIGNALIX PRO</b> - Test message! Your alerts are connected.");
    setTgTest(ok?"Connected! Test message sent.":"Failed. Check your bot token and chat ID.");
    setTgSending(false);
  };

  // PAPER TRADING: check orders + positions + bots every 15s
  useEffect(function(){
    if(!coins.length)return;
    var timer=setInterval(function(){
      var livePrices={};
      coins.forEach(function(c){livePrices[c.id]=c.current_price;});
      var acc=paper;
      // Check pending orders
      if(acc.orders&&acc.orders.length) acc=paperCheckOrders(acc,livePrices);
      // Check SL/TP/liquidation/trailing on open positions
      if(acc.positions&&Object.keys(acc.positions).length) acc=paperCheckPositions(acc,livePrices);
      // Tick DCA bots
      if(acc.bots&&acc.bots.length){
        acc.bots.forEach(function(bot){
          if(bot.active&&bot.type==="DCA") acc=paperDcaTick(acc,bot,livePrices);
        });
      }
      if(acc!==paper) savePaper(acc);
    },15000);
    return function(){clearInterval(timer);};
  },[coins,paper]);

  // TIER 3: LOAD SOCIAL DATA
  var loadSocialFn=useCallback(async function(c){
    setSocialLoading(true);
    var nc=c||socialCoin;
    var d=await fetchSocialData(nc.id);
    setSocialData(function(prev){var n=Object.assign({},prev);n[nc.id]=d;return n;});
    setSocialLoading(false);
  },[socialCoin]);
  useEffect(function(){if(tab==="social")loadSocialFn();},[tab,socialCoin]);

  // TIER 3: LOAD WHALE ALERTS
  var loadWhalesFn=useCallback(async function(){
    setWhaleLoading(true);
    var data=await fetchWhaleAlerts(whaleMin);
    setWhales(data);setWhaleLoading(false);
  },[whaleMin]);
  useEffect(function(){if(tab==="onchain")loadWhalesFn();},[tab,whaleMin]);

  // TIER 3: PAPER TRADING -- buy/sell
  // Execute market or place pending order
  var paperSubmitOrder=function(){
    var lv=coins.find(function(c){return c.id===paperCoin.id;});
    if(!lv)return;
    var lp=lv.current_price;
    var marginUsd=paper.cash*(orderMarginPct/100);
    if(marginUsd<5){alert("Margin too small. Increase %.");return;}
    if(orderType==="MARKET"){
      var result=paperOpenPosition(paper,paperCoin,lp,orderDir,orderLeverage,orderSL,orderTP,0,marginUsd);
      if(result.error){alert(result.error);return;}
      savePaper(result);
    } else if(orderType==="TRAILING"){
      var result2=paperOpenPosition(paper,paperCoin,lp,orderDir,orderLeverage,0,0,orderTrail,marginUsd);
      if(result2.error){alert(result2.error);return;}
      savePaper(result2);
    } else {
      // Pending orders
      var trigger=parseFloat(orderTrigger);
      var limit2=parseFloat(orderLimit)||trigger;
      if(!trigger||isNaN(trigger)){alert("Enter trigger price.");return;}
      var oType=orderType==="LIMIT"?(orderDir==="LONG"?"LIMIT_BUY":"LIMIT_SELL"):orderType==="STOP"?(orderDir==="LONG"?"STOP_BUY":"STOP_SELL"):"STOP_LIMIT_BUY";
      var o={coinId:paperCoin.id,type:oType,direction:orderDir,leverage:orderLeverage,marginUsd:marginUsd,triggerPrice:trigger,limitPrice:limit2,slPct:orderSL,tpPct:orderTP};
      if(orderType==="OCO"){
        var t2=parseFloat(orderTrigger2);
        if(!t2||isNaN(t2)){alert("Enter second OCO price.");return;}
        var id1=Date.now(),id2=Date.now()+1;
        var o1=Object.assign({},o,{id:id1,ocoId:id2,triggerPrice:trigger,status:"PENDING",ts:Date.now()});
        var o2=Object.assign({},o,{id:id2,ocoId:id1,triggerPrice:t2,type:orderDir==="LONG"?"LIMIT_SELL":"LIMIT_BUY",status:"PENDING",ts:Date.now()});
        var acc2=Object.assign({},paper,{orders:paper.orders.concat([o1,o2])});
        savePaper(acc2);
      } else {
        savePaper(paperPlaceOrder(paper,o));
      }
    }
  };

  var paperCloseFn=function(posKey){
    var lv=coins.find(function(c){var pos=paper.positions[posKey];return pos&&c.id===pos.coinId;});
    if(!lv)return;
    var result=paperClosePosition(paper,posKey,lv.current_price,"manual");
    if(result.error){alert(result.error);return;}
    savePaper(result);
  };

  var paperCancelOrderFn=function(orderId){
    savePaper(paperCancelOrder(paper,orderId));
  };

  var paperAddDcaBot=function(){
    var lv=coins.find(function(c){return c.id===dcaCoin.id;});
    if(!lv)return;
    var bot={id:Date.now(),type:"DCA",coinId:dcaCoin.id,sym:dcaCoin.sym,usdPerBuy:dcaUsd,dropPct:dcaDrop,intervalMs:dcaInterval*60000,maxBuys:dcaMaxBuys,buyCount:0,lastBuyPrice:null,lastBuyTime:null,active:true,created:Date.now()};
    savePaper(Object.assign({},paper,{bots:paper.bots.concat([bot])}));
  };

  var paperAddGridBot=function(){
    var lp2=parseFloat(gridLow),hp=parseFloat(gridHigh);
    if(!lp2||!hp||lp2>=hp){alert("Enter valid low/high price range.");return;}
    var lv=coins.find(function(c){return c.id===gridCoin.id;});
    if(!lv)return;
    var levels=initGridBot({lowerPrice:lp2,upperPrice:hp,gridCount:gridCount},lv.current_price);
    var bot={id:Date.now(),type:"GRID",coinId:gridCoin.id,sym:gridCoin.sym,lowerPrice:lp2,upperPrice:hp,gridCount:gridCount,usdPerGrid:gridUsdPerGrid,levels:levels,active:true,created:Date.now(),fillCount:0};
    savePaper(Object.assign({},paper,{bots:paper.bots.concat([bot])}));
  };

  var paperToggleBot=function(botId){
    var newBots=paper.bots.map(function(b){return b.id===botId?Object.assign({},b,{active:!b.active}):b;});
    savePaper(Object.assign({},paper,{bots:newBots}));
  };

  var paperDeleteBot=function(botId){
    savePaper(Object.assign({},paper,{bots:paper.bots.filter(function(b){return b.id!==botId;})}));
  };

  var paperReset=function(){
    if(!window.confirm("Reset paper account? All positions, orders and bots will be lost."))return;
    savePaper(createPaperAccount());
  };

  // OPTIONS CHAIN BUILDER
  var buildOptChain=useCallback(function(){
    setOptLoading(true);
    var spot=optSpot||(INDIA_MOCK[optAsset.id]||22480);
    var chain=buildOptionsChain(spot,optExpiry,optIV);
    setOptChain(chain);setOptLoading(false);
    var lotMap={NIFTY:50,BANKNIFTY:15,SENSEX:10,FINNIFTY:40};
    setOptLotSize(lotMap[optAsset.id]||50);
  },[optAsset,optExpiry,optIV,optSpot]);

  useEffect(function(){if(tab==="options")buildOptChain();},[tab,optAsset,optExpiry,optIV]);

  // CRISIS PREDICTOR -- AI + macro data
  var runCrisisPredictor=useCallback(async function(){
    setCrisisLoading(true);
    // Build macro snapshot from available data
    var btcDom=glData&&glData.market_cap_percentage?glData.market_cap_percentage.btc:54;
    var fgVal=fg?parseInt(fg.value):50;
    var indicators={
      yieldCurveInversion: 55,   // simulated -- real would need FRED API
      creditSpread: 42,
      vixLevel: 45,
      usdStrength: 52,
      commodityStress: 38,
      btcDominance: btcDom>60?70:btcDom<40?65:40,
      fxVolatility: 48,
      sentimentExtreme: fgVal<20?85:fgVal>80?75:50,
    };
    var localScore=calcCrisisScore(indicators);
    // Ask AI for deeper crisis analysis
    try{
      var btcChg=coins.find(function(c){return c.id==="bitcoin";});
      var ethChg=coins.find(function(c){return c.id==="ethereum";});
      var prompt="You are a macro risk analyst. Analyze current financial crisis probability.\\n\\n"+
        "DATA: F&G="+fgVal+"/100 | BTC_dom="+btcDom.toFixed(1)+"% | "+
        "BTC_24h="+(btcChg?btcChg.price_change_percentage_24h.toFixed(2):"?")+"%"+" | "+
        "ETH_24h="+(ethChg?ethChg.price_change_percentage_24h.toFixed(2):"?")+"%" +
        "Local risk score: "+localScore.score+"/100 ("+localScore.level+")\\n\\n"+
        'Return ONLY JSON: {"crisisScore":45,"level":"MODERATE","probability6m":25,"topRisks":["risk1","risk2","risk3"],"safehavens":["gold","usd","bonds"],"triggerEvents":["trigger1","trigger2"],"indiaImpact":"how India markets would be affected","cryptoImpact":"how crypto reacts","recommendation":"what retail investors should do","historicalComparison":"closest historical parallel","timeline":"when risks could materialize"}';
      var res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:prompt}]})});
      var d=await res.json();
      var text=d.content&&d.content[0]?d.content[0].text:"";
      var s=text.replace(/\u0060\u0060\u0060json|\u0060\u0060\u0060/g,"").trim();
      var a=s.indexOf("{"),b=s.lastIndexOf("}");
      if(a!==-1&&b>a)s=s.slice(a,b+1);
      var aiResult=JSON.parse(s);
      var fullResult=Object.assign({},localScore,aiResult,{indicators:indicators,ts:Date.now()});
      setCrisisResult(fullResult);
      setCrisisHistory(function(p){return [fullResult].concat(p).slice(0,10);});
    }catch(e){
      setCrisisResult(Object.assign({},localScore,{indicators:indicators,ts:Date.now(),topRisks:["API connection required for full analysis"],recommendation:"Run with active internet connection"}));
    }
    setCrisisLoading(false);
  },[fg,glData,coins,tab]);

  useEffect(function(){if(tab==="crisis")runCrisisPredictor();},[tab]);

  // RISK LAB -- load and compute all analytics
  var loadRiskLab=useCallback(async function(targetCoin){
    var coin2=targetCoin||rlCoin;
    setRlLoading(true);
    // Fetch 90-day daily candles for selected coin
    var cd,tfD={id:"1d",label:"1D",interval:"1d",limit:90,intraday:false};
    try{cd=await fetchBinance(coin2.id,tfD);}
    catch(_){cd=getMockCandles(coin2.id,tfD);}
    setRlCandles(cd);
    // Fetch shorter timeframe for all coins (scanner-style, for beta calc)
    var allMap={};
    try{
      await Promise.all(COINS.slice(0,5).map(async function(c){
        try{var d=await fetchBinance(c.id,tfD);allMap[c.id]=d;}catch(_){allMap[c.id]=getMockCandles(c.id,tfD);}
      }));
    }catch(_){}
    setRlAllCandles(allMap);
    
    var prices=cd.map(function(c){return c.close;});
    var rets=dailyReturns(prices);
    
    // Compute all metrics
    var varc=calcVaRCVaR(rets,0.95);
    var dd=calcDrawdowns(prices);
    var factors=calcFactors(cd,allMap);
    var regime=detectVolRegime(rets);
    var taRes=runTA(prices,cd.map(function(c){return c.vol;}));
    var decomp=calcRiskDecomp(rets,prices,cd);
    var quality=calcPortfolioQuality(taRes,varc,dd,factors);
    var dist=buildDistributionCurve(rets);
    
    setRlVaR(varc);setRlDD(dd);setRlFactors(factors);
    setRlRegime(regime);setRlDecomp(decomp);setRlQuality(quality);setRlDist(dist);
    setRlLoading(false);
  },[rlCoin]);
  
  useEffect(function(){if(tab==="risklab")loadRiskLab();},[tab,rlCoin]);

  // GTT ORDER MANAGEMENT
  function saveGTT(arr){setGttOrders(arr);try{localStorage.setItem("sx_gtt",JSON.stringify(arr));}catch(_){}}
  function addGTT(){
    if(!gttForm.triggerPrice||!gttForm.qty)return;
    var o=createGTT(gttForm.sym,gttForm.sym,gttForm.type,parseFloat(gttForm.triggerPrice),parseInt(gttForm.qty),parseFloat(gttForm.limitPrice)||parseFloat(gttForm.triggerPrice));
    saveGTT(gttOrders.concat([o]));
    setGttForm({sym:"NIFTY",triggerPrice:"",qty:1,limitPrice:"",type:"BUY"});
  }
  function deleteGTT(id){saveGTT(gttOrders.filter(function(o){return o.id!==id;}));}

  // BASKET ORDER MANAGEMENT
  function saveBaskets(arr){setBaskets(arr);try{localStorage.setItem("sx_baskets",JSON.stringify(arr));}catch(_){}}
  function addToBasket(){setBasketOrders(function(p){return p.concat([{sym:"",type:"BUY",qty:1,orderType:"MARKET",price:"",id:Date.now()}]);});}
  function saveBasketFn(){
    if(!basketOrders.length){alert("Add at least one order.");return;}
    var b=createBasket(basketName,basketOrders);
    saveBaskets(baskets.concat([b]));
    setBasketOrders([]);setBasketName("My Basket");
  }
  function executeBasket(basketId){
    var updated=baskets.map(function(b){return b.id===basketId?Object.assign({},b,{status:"EXECUTED",executedAt:Date.now()}):b;});
    saveBaskets(updated);
  }

  // COMPUTED
  var mkt=coins.find(function(c){return c.id===coin.id;});
  var portLive=portfolio.map(function(p){
    var lv=coins.find(function(c){return c.id===p.id;});
    var lp=lv?lv.current_price:p.buyPrice,val=lp*p.amount,cost=p.buyPrice*p.amount;
    return Object.assign({},p,{lp:lp,val:val,cost:cost,pnl:val-cost,pnlPct:(val-cost)/cost*100});
  });
  var totVal=portLive.reduce(function(a,b){return a+b.val;},0);
  var totCost=portLive.reduce(function(a,b){return a+b.cost;},0);
  var totPnl=totVal-totCost;

  var visEnd=zoomEnd!=null?zoomEnd:candles.length-1;
  var visStart=zoomStart;
  var visCandles=candles.slice(visStart,visEnd+1);
  var A=ta.arrays||{};
  var visSubData=subData.slice(visStart,visEnd+1);
  var visInds={
    e20:A.e20?A.e20.slice(visStart,visEnd+1):null,
    e50:A.e50?A.e50.slice(visStart,visEnd+1):null,
    e200:A.e200?A.e200.slice(visStart,visEnd+1):null,
    bbU:A.bbA?A.bbA.map(function(b){return b?b.u:null;}).slice(visStart,visEnd+1):null,
    bbL:A.bbA?A.bbA.map(function(b){return b?b.l:null;}).slice(visStart,visEnd+1):null,
    vwap:A.vwA?A.vwA.slice(visStart,visEnd+1):null,
  };
  function zoomIn(){var r=visEnd-visStart,c2=Math.floor((visStart+visEnd)/2),h=Math.max(5,Math.floor(r*0.35));setZoomStart(Math.max(0,c2-h));setZoomEnd(Math.min(candles.length-1,c2+h));}
  function zoomOut(){var r=visEnd-visStart,c2=Math.floor((visStart+visEnd)/2),h=Math.min(Math.floor(candles.length/2),Math.floor(r*0.8));setZoomStart(Math.max(0,c2-h));setZoomEnd(Math.min(candles.length-1,c2+h));}
  function panLeft(){var r=visEnd-visStart,s=Math.max(1,Math.floor(r*0.15)),ns=Math.max(0,visStart-s);setZoomStart(ns);setZoomEnd(ns+r);}
  function panRight(){var r=visEnd-visStart,s=Math.max(1,Math.floor(r*0.15)),ne=Math.min(candles.length-1,visEnd+s);setZoomEnd(ne);setZoomStart(ne-r);}

  var watchCoins=coins.filter(function(c){return watchlist.includes(c.id);});
  var filteredNews=news.filter(function(n){return newsFilter==="all"||n.sentiment===newsFilter;});
  var filteredHist=sigHist.filter(function(s){return(histFilter==="ALL"||s.signal===histFilter)&&(histCoin==="ALL"||s.coin===histCoin);});
  var rated=sigHist.filter(function(s){return s.outcome;});
  var wins=rated.filter(function(s){return s.outcome==="win";});
  var acc=rated.length>0?(wins.length/rated.length*100).toFixed(1):null;

  var sortedScanResults=scanResults.slice().sort(function(a,b){
    if(scanSort==="bullScore")return b.bullScore-a.bullScore;
    if(scanSort==="bearScore")return b.bearScore-a.bearScore;
    var sv=function(s){return s==="BUY"?2:s==="SELL"?0:1;};
    return sv(b.signal)-sv(a.signal);
  });

  var TABS=[
    {id:"dash",l:"CRYPTO"},{id:"markets",l:"MARKETS"},
    {id:"risklab",l:"RISK LAB"},{id:"options",l:"OPTIONS"},
    {id:"crisis",l:"CRISIS RADAR"},{id:"tools",l:"CALC & TOOLS"},
    {id:"scanner",l:"SCANNER"},{id:"analyze",l:"ANALYZER"},
    {id:"watchlist",l:"WATCHLIST"},{id:"news",l:"NEWS"},
    {id:"social",l:"SOCIAL"},{id:"onchain",l:"ON-CHAIN"},
    {id:"paper",l:"PAPER TRADE"},{id:"backtest",l:"BACKTEST"},
    {id:"journal",l:"JOURNAL"},{id:"portfolio",l:"PORTFOLIO"},
    {id:"signals",l:"SIGNALS"},{id:"telegram",l:"TELEGRAM"},
    {id:"chat",l:"AI CHAT"},
  ];

  var css=[
    "@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@700;800&display=swap');",
    "*{box-sizing:border-box;margin:0;padding:0}",
    "::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:"+BDL+"}",
    "@keyframes spin{to{transform:rotate(360deg)}}",
    "@keyframes shimmer{0%,100%{opacity:.3}50%{opacity:.7}}",
    "@keyframes fadeUp{from{transform:translateY(10px);opacity:0}to{opacity:1}}",
    "@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}",
    "@keyframes slideIn{from{transform:translateX(110%)}to{transform:translateX(0)}}",
    ".fu{animation:fadeUp .35s ease}.hr:hover{background:"+S3+"!important}",
    "select,input,textarea{background:"+S1+";border:1px solid "+BD+";color:"+TX+";padding:0 10px;border-radius:5px;font-family:inherit;font-size:11px}",
    "textarea{padding:8px 10px;resize:vertical;}",
    "select:focus,input:focus,textarea:focus{outline:none;border-color:"+G+"50}input::placeholder,textarea::placeholder{color:"+MT+"}",
    ".btn{background:"+S2+";border:1px solid "+BD+";color:"+G+";padding:3px 11px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:9.5px;font-weight:700;transition:all .15s}",
    ".btn:hover{background:"+G+"18;border-color:"+G+"}",
    ".tbtn{background:transparent;border:none;cursor:pointer;font-family:inherit;transition:all .2s}",
    "@media(max-width:767px){.hm{display:none!important}.fm{width:100%!important;min-width:0!important}.cm{flex-direction:column!important}.g1{grid-template-columns:1fr!important}}",
  ].join(" ");

  return(
    <div style={{minHeight:"100vh",background:"#030308",color:TX,fontFamily:"IBM Plex Mono, monospace"}}>
      <style>{css}</style>

      {/* TOASTS */}
      {toasts.length>0&&(
        <div style={{position:"fixed",top:64,right:16,zIndex:9999,display:"flex",flexDirection:"column",gap:8}}>
          {toasts.map(function(t,i){
            return(
              <div key={i} style={{background:S2,border:"1px solid "+G+"60",borderRadius:8,padding:"12px 16px",minWidth:260,animation:"slideIn .3s ease",boxShadow:"0 4px 24px #00000088"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <span style={{color:G,fontSize:9.5,fontWeight:700}}>PRICE ALERT TRIGGERED</span>
                  <button onClick={function(){setToasts(function(p){return p.filter(function(_,j){return j!==i;});});}} style={{background:"transparent",border:"none",color:MT,cursor:"pointer",fontSize:14}}>x</button>
                </div>
                <div style={{color:TX,fontSize:11}}>{t.sym} hit {t.dir==="above"?"above":"below"} {fpr(t.targetPrice)}</div>
                <div style={{color:MT,fontSize:9.5,marginTop:2}}>Current: {fpr(t.hitPrice)}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* HEADER */}
      <div style={{background:S1,borderBottom:"1px solid "+BD,position:"sticky",top:0,zIndex:100}}>
        <div style={{height:52,display:"flex",alignItems:"center",padding:"0 "+(isMobile?"14px":"18px")}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginRight:isMobile?"auto":10}}>
            <div style={{width:26,height:26,borderRadius:7,background:"linear-gradient(135deg,"+G+","+B+")",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>!</div>
            <div>
              <div style={{fontFamily:"Syne, sans-serif",fontWeight:800,fontSize:14,color:G,letterSpacing:3,lineHeight:1}}>SIGNALIX</div>
              <div style={{fontSize:6,color:MT,letterSpacing:3}}>PRO v4</div>
            </div>
          </div>
          {!isMobile&&TABS.map(function(t){return <button key={t.id} onClick={function(){setTab(t.id);}} className="tbtn" style={{fontSize:8,fontWeight:600,letterSpacing:0.8,padding:"0 8px",height:52,color:tab===t.id?G:MT,borderBottom:"2px solid "+(tab===t.id?G:"transparent")}}>{t.l}</button>;})}
          {!isMobile&&(
            <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10}}>
              {fg&&market==="crypto"&&<span style={{fontSize:9.5,color:parseInt(fg.value)<40?R:parseInt(fg.value)<60?AM:G}}>F&G {fg.value}</span>}
              {market==="forex"&&<span style={{fontSize:9,color:AM}}>FOREX</span>}
              {market==="stocks"&&<span style={{fontSize:9,color:B}}>US STOCKS</span>}
              {alerts.length>0&&<span style={{fontSize:9,color:AM}}>{alerts.length} alerts</span>}
              <div style={{width:6,height:6,borderRadius:"50%",background:demo?AM:G,animation:"pulse 2s infinite"}}/>
            </div>
          )}
          {isMobile&&<button onClick={function(){setNav(function(n){return !n;});}} style={{background:"transparent",border:"none",color:TX,fontSize:22,cursor:"pointer"}}>{nav?"X":"="}</button>}
        </div>
        {isMobile&&nav&&(
          <div style={{borderTop:"1px solid "+BD,paddingBottom:8}}>
            {TABS.map(function(t){return <button key={t.id} onClick={function(){setTab(t.id);setNav(false);}} style={{display:"block",width:"100%",textAlign:"left",padding:"10px 14px",border:"none",background:tab===t.id?G+"0d":"transparent",cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:600,color:tab===t.id?G:MT,borderLeft:"2px solid "+(tab===t.id?G:"transparent")}}>{t.l}</button>;})}
          </div>
        )}
      </div>

      {/* DEMO BANNER */}
      {demo&&<div style={{background:AM+"0d",borderBottom:"1px solid "+AM+"30",padding:"6px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><span style={{fontSize:9.5,color:AM}}>DEMO MODE - APIs unavailable from sandbox. Simulated data. AI fully functional.</span><button onClick={loadDashFn} className="btn">Retry Live</button></div>}

      {/* ====== DASHBOARD ====== */}
      {tab==="dash"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1400,margin:"0 auto"}} className="fu">
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:9,marginBottom:14}}>
            {[
              {l:"MARKET CAP",v:fb(glData&&glData.total_market_cap?glData.total_market_cap.usd:null),sub:fp(glData?glData.market_cap_change_percentage_24h_usd:null),sc:pc(glData?glData.market_cap_change_percentage_24h_usd:null)},
              {l:"24H VOLUME",v:fb(glData&&glData.total_volume?glData.total_volume.usd:null)},
              {l:"BTC DOM",v:glData&&glData.market_cap_percentage?glData.market_cap_percentage.btc.toFixed(2)+"%":"--"},
              {l:"ACTIVE COINS",v:glData?(glData.active_cryptocurrencies||"--").toLocaleString():"--"},
            ].map(function(s,i){
              return(
                <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"11px 12px"}}>
                  <div style={{color:MT,fontSize:8,letterSpacing:2,marginBottom:5}}>{s.l}</div>
                  {loadDash?<Skel h={18} w="65%"/>:<div><div style={{color:TX,fontSize:17,fontWeight:700}}>{s.v||"--"}</div>{s.sub&&<div style={{color:s.sc,fontSize:10,marginTop:2}}>{s.sub}</div>}</div>}
                </div>
              );
            })}
          </div>
          <div className="g1" style={{display:"grid",gridTemplateColumns:"1fr 200px",gap:14}}>
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:14,overflowX:"auto"}}>
              <div style={{fontSize:8.5,color:MT,letterSpacing:2,marginBottom:12}}>LIVE MARKETS</div>
              <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?500:"auto"}}>
                <thead><tr>{["COIN","PRICE","24H","7D","MKT CAP","SIGNAL","WATCH",""].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"4px 8px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                <tbody>
                  {loadDash?Array.from({length:8}).map(function(_,i){return <tr key={i}>{Array.from({length:8}).map(function(_,j){return <td key={j} style={{padding:"9px 8px",borderBottom:"1px solid "+BD}}><Skel/></td>;})}</tr>;}):
                  coins.map(function(c){
                    var cfg=COINS.find(function(x){return x.id===c.id;}),ch24=c.price_change_percentage_24h,ch7=c.price_change_percentage_7d_in_currency,qs=ch24>5?"BUY":ch24<-5?"SELL":"HOLD";
                    var inWL=watchlist.includes(c.id);
                    return(
                      <tr key={c.id} className="hr" style={{cursor:"pointer"}}>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:cfg?cfg.col:MT,borderRadius:2}}/><div><div style={{fontWeight:700,fontSize:11}}>{(c.symbol||"").toUpperCase()}</div><div style={{color:MT,fontSize:8}}>{c.name}</div></div></div></td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:11}}>{fpr(c.current_price)}</td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:pc(ch24),fontWeight:700,fontSize:10}}>{fp(ch24)}</td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:pc(ch7),fontWeight:700,fontSize:10}}>{ch7?fp(ch7):"--"}</td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{fb(c.market_cap)}</td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD}}><Tag label={qs} color={sc(qs)}/></td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD}}><button onClick={function(){toggleWL(c.id);}} style={{background:inWL?G+"18":"transparent",border:"1px solid "+(inWL?G:BD),color:inWL?G:MT,width:26,height:22,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>{inWL?"*":"+"}</button></td>
                        <td style={{padding:"10px 8px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setCoin(cfg||COINS[0]);setTab("analyze");}}>GO</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="hm" style={{display:"flex",flexDirection:"column",gap:10}}>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13,textAlign:"center"}}>
                <div style={{fontSize:8,color:MT,letterSpacing:2,marginBottom:8}}>FEAR AND GREED</div>
                <FGGauge value={fg?fg.value:null} label={fg?fg.value_classification:null}/>
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                <div style={{fontSize:8,color:MT,letterSpacing:2,marginBottom:10}}>TOP MOVERS</div>
                {coins.slice().sort(function(a,b){return Math.abs(b.price_change_percentage_24h||0)-Math.abs(a.price_change_percentage_24h||0);}).slice(0,6).map(function(c){
                  return <div key={c.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid "+BD}}><span style={{fontSize:10.5,fontWeight:700}}>{(c.symbol||"").toUpperCase()}</span><span style={{fontSize:10.5,fontWeight:700,color:pc(c.price_change_percentage_24h)}}>{fp(c.price_change_percentage_24h)}</span></div>;
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====== WATCHLIST ====== */}
      {tab==="watchlist"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1200,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>MY WATCHLIST</div><div style={{color:MT,fontSize:9.5,marginTop:2}}>Pin coins with the + button on Market tab</div></div>
            <Tag label={watchlist.length+" coins"} color={G}/>
          </div>
          {watchlist.length===0&&<div style={{textAlign:"center",padding:60,color:MT,fontSize:12}}>No coins pinned. Go to MARKET and click + to add.</div>}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
            {watchCoins.map(function(c){
              var cfg=COINS.find(function(x){return x.id===c.id;}),ch24=c.price_change_percentage_24h,qs=ch24>5?"BUY":ch24<-5?"SELL":"HOLD";
              return(
                <div key={c.id} style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:15}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:4,height:26,background:cfg?cfg.col:MT,borderRadius:2}}/><div><div style={{fontWeight:800,fontSize:13}}>{(c.symbol||"").toUpperCase()}</div><div style={{color:MT,fontSize:8.5}}>{c.name}</div></div></div>
                    <button onClick={function(){toggleWL(c.id);}} style={{background:"transparent",border:"1px solid "+BD,color:MT,padding:"2px 8px",borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9}}>Remove</button>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:12}}>
                    <div><div style={{fontSize:20,fontWeight:800}}>{fpr(c.current_price)}</div><div style={{fontSize:11,color:pc(ch24),fontWeight:700,marginTop:2}}>{fp(ch24)} 24h</div></div>
                    <div style={{textAlign:"right"}}><Tag label={qs} color={sc(qs)}/><div style={{color:MT,fontSize:8.5,marginTop:6}}>{fb(c.market_cap)} MCap</div></div>
                  </div>
                  <div style={{padding:"7px 10px",background:S3,borderRadius:6,display:"flex",justifyContent:"space-between",marginBottom:10}}>
                    <span style={{color:MT,fontSize:9}}>High</span><span style={{color:G,fontSize:9.5,fontWeight:600}}>{fpr(c.high_24h)}</span>
                    <span style={{color:MT,fontSize:9}}>Low</span><span style={{color:R,fontSize:9.5,fontWeight:600}}>{fpr(c.low_24h)}</span>
                  </div>
                  <div style={{display:"flex",gap:7}}>
                    <button className="btn" onClick={function(){setCoin(cfg||COINS[0]);setTab("analyze");}} style={{flex:1}}>Analyze</button>
                    <button className="btn" onClick={function(){setNewsCoin(cfg||COINS[0]);setTab("news");}} style={{flex:1}}>News</button>
                  </div>
                </div>
              );
            })}
          </div>
          {COINS.filter(function(c){return !watchlist.includes(c.id);}).length>0&&(
            <div style={{marginTop:18,background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
              <div style={{fontSize:8.5,color:MT,marginBottom:10}}>QUICK ADD</div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {COINS.filter(function(c){return !watchlist.includes(c.id);}).map(function(c){return <button key={c.id} onClick={function(){toggleWL(c.id);}} style={{background:S3,border:"1px solid "+BD,color:TX,padding:"5px 14px",borderRadius:20,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:600}}>+ {c.sym}</button>;})}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ====== TIER 2: SCANNER + CORRELATION ====== */}
      {tab==="scanner"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1400,margin:"0 auto"}} className="fu">

          {/* SCANNER SECTION */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>MULTI-COIN SCANNER</div><div style={{color:MT,fontSize:9.5,marginTop:2}}>15-indicator consensus across all 10 coins</div></div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              {/* TF selector - all 6 */}
              <div style={{display:"flex",gap:4}}>
                {TF.map(function(t){return <button key={t.id} onClick={function(){setScanTf(t);}} style={{height:30,padding:"0 10px",border:"1px solid "+(scanTf.id===t.id?G:BD),background:scanTf.id===t.id?G+"12":"transparent",color:scanTf.id===t.id?G:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9.5,fontWeight:700}}>{t.label}</button>;})}
              </div>
              {/* Sort */}
              <select value={scanSort} onChange={function(e){setScanSort(e.target.value);}} style={{height:30,fontSize:9.5,minWidth:130}}>
                <option value="bullScore">Sort: Most Bullish</option>
                <option value="bearScore">Sort: Most Bearish</option>
                <option value="signal">Sort: Signal</option>
              </select>
              <button onClick={runScanner} disabled={scanLoading} className="btn" style={{height:30,padding:"0 14px"}}>{scanLoading?"Scanning...":"Refresh"}</button>
            </div>
          </div>

          {scanLoading&&(
            <div style={{textAlign:"center",padding:40}}><Spin size={28}/><div style={{color:MT,marginTop:12,fontSize:11}}>Fetching {COINS.length} coins on {scanTf.label}...</div></div>
          )}
          {!scanLoading&&sortedScanResults.length>0&&(
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,overflowX:"auto",marginBottom:24}}>
              <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?700:"auto"}}>
                <thead>
                  <tr>
                    {["RANK","COIN","PRICE","24H","SIGNAL","BULL%","BEAR%","CONSENSUS","RSI","MACD","EMA","SAR","TREND","ACTION"].map(function(h){
                      return <th key={h} style={{color:DM,fontSize:7.5,padding:"8px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500,letterSpacing:0.5}}>{h}</th>;
                    })}
                  </tr>
                </thead>
                <tbody>
                  {sortedScanResults.map(function(row,idx){
                    var cfg=row.coin,bullPct=row.bullScore;
                    return(
                      <tr key={cfg.id} className="hr" style={{cursor:"pointer"}}>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:idx<3?G:MT,fontWeight:700,fontSize:12}}>#{idx+1}</td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                          <div style={{display:"flex",alignItems:"center",gap:6}}>
                            <div style={{width:3,height:20,background:cfg.col,borderRadius:2}}/>
                            <div><div style={{fontWeight:700,fontSize:11}}>{cfg.sym}</div><div style={{color:MT,fontSize:8}}>{cfg.name}</div></div>
                          </div>
                        </td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:10.5}}>{fpr(row.price)}</td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(row.ch24),fontWeight:700,fontSize:10}}>{fp(row.ch24)}</td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={row.signal} color={sc(row.signal)}/></td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                          <div style={{display:"flex",alignItems:"center",gap:6}}>
                            <div style={{width:40,background:BD,borderRadius:2,height:5,overflow:"hidden"}}><div style={{width:bullPct+"%",height:"100%",background:G}}/></div>
                            <span style={{color:G,fontSize:9.5,fontWeight:700}}>{bullPct.toFixed(0)}%</span>
                          </div>
                        </td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                          <span style={{color:R,fontSize:9.5,fontWeight:700}}>{row.bearScore.toFixed(0)}%</span>
                        </td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                          <span style={{color:MT,fontSize:9}}>{row.ta.bull+"/"+(row.ta.bull+row.ta.bear)}</span>
                        </td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={row.rsi!=null?row.rsi.toFixed(1):"--"} color={row.rsi!=null?row.rsi>70?R:row.rsi<30?G:MT:MT}/></td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={(row.macdH||0)>0?"BULL":"BEAR"} color={(row.macdH||0)>0?G:R}/></td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                          <div style={{display:"flex",flexDirection:"column",gap:3}}>
                            <Tag label={row.emaSignal} color={row.emaSignal==="GOLDEN"?G:R}/>
                            {row.ta.e200!=null&&<Tag label={(row.ta.price||0)>(row.ta.e200||0)?"ABOVE 200":"BELOW 200"} color={(row.ta.price||0)>(row.ta.e200||0)?G:R}/>}
                          </div>
                        </td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={row.sarBull?"BULL":"BEAR"} color={row.sarBull?G:R}/></td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:(row.trend||"").includes("BULL")?G:(row.trend||"").includes("BEAR")?R:AM,fontSize:8.5,fontWeight:600}}>{row.trend}</td>
                        <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setCoin(cfg);setTab("analyze");}}>GO</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TIER 2: CORRELATION MATRIX */}
          <div style={{marginTop:8}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
              <div><div style={{color:TX,fontSize:13,fontWeight:700}}>CORRELATION MATRIX</div><div style={{color:MT,fontSize:9.5,marginTop:2}}>Pearson correlation of daily returns. Helps diversify portfolio.</div></div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{display:"flex",gap:4}}>
                  {[TF[3],TF[4],TF[5]].map(function(t){return <button key={t.id} onClick={function(){setCorrTf(t);}} style={{height:30,padding:"0 10px",border:"1px solid "+(corrTf.id===t.id?CY:BD),background:corrTf.id===t.id?CY+"12":"transparent",color:corrTf.id===t.id?CY:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9.5,fontWeight:700}}>{t.label}</button>;})}
                </div>
                <button onClick={runCorrelation} disabled={corrLoading} className="btn" style={{height:30,padding:"0 14px",borderColor:CY,color:CY}}>{corrLoading?"Computing...":"Refresh"}</button>
              </div>
            </div>

            {corrLoading&&<div style={{textAlign:"center",padding:30}}><Spin size={24}/><div style={{color:MT,marginTop:10,fontSize:10}}>Computing correlations...</div></div>}

            {corrData&&!corrLoading&&(
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <table style={{borderCollapse:"separate",borderSpacing:2,minWidth:isMobile?600:"auto"}}>
                  <thead>
                    <tr>
                      <th style={{width:50,fontSize:8,color:MT,padding:"4px 6px",textAlign:"left"}}></th>
                      {corrData.syms.map(function(sym){return <th key={sym} style={{fontSize:8.5,color:MT,padding:"4px 8px",fontWeight:600,textAlign:"center",minWidth:52}}>{sym}</th>;})}
                    </tr>
                  </thead>
                  <tbody>
                    {corrData.syms.map(function(rowSym){
                      return(
                        <tr key={rowSym}>
                          <td style={{fontSize:8.5,color:TX,fontWeight:700,padding:"4px 8px",whiteSpace:"nowrap"}}>{rowSym}</td>
                          {corrData.syms.map(function(colSym){
                            var val=corrData.matrix[rowSym][colSym];
                            var isId=rowSym===colSym;
                            var bg=isId?G+"22":corrColor(val)+"33";
                            var textCol=isId?G:Math.abs(val)>0.5?(val>0?G:R):TX;
                            return(
                              <td key={colSym} style={{padding:"3px",textAlign:"center"}}>
                                <div style={{background:bg,borderRadius:4,padding:"5px 4px",minWidth:46,border:"1px solid "+(isId?G+"40":corrColor(val)+"25")}}>
                                  <div style={{fontSize:9,fontWeight:700,color:textCol}}>{isId?"--":val.toFixed(2)}</div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {/* Legend */}
                <div style={{display:"flex",gap:16,marginTop:14,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontSize:8.5,color:MT}}>Correlation legend:</span>
                  {[{r:">0.7",c:G,l:"Strong positive"},{"r":"0.4-0.7",c:"#55aa44",l:"Moderate positive"},{"r":"~0",c:MT,l:"Uncorrelated"},{"r":"-0.4 to -0.7",c:"#cc4444",l:"Moderate negative"},{r:"<-0.7",c:R,l:"Strong negative"}].map(function(x,i){
                    return <div key={i} style={{display:"flex",alignItems:"center",gap:5,fontSize:8.5,color:MT}}><div style={{width:28,height:12,background:x.c+"33",border:"1px solid "+x.c+"55",borderRadius:3,display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{fontSize:7,color:x.c,fontWeight:700}}>{x.r}</span></div>{x.l}</div>;
                  })}
                </div>
                <div style={{marginTop:10,fontSize:8.5,color:MT}}>High correlation = coins move together (less diversification). Low/negative correlation = better portfolio hedge.</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====== MARKETS HUB ====== */}
      {tab==="markets"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1400,margin:"0 auto"}} className="fu">
          {/* Market type toggle */}
          <div style={{display:"flex",gap:6,marginBottom:18,flexWrap:"wrap",alignItems:"center"}}>
            <div style={{color:TX,fontSize:13,fontWeight:700,marginRight:8}}>MARKETS HUB</div>
            {[["crypto","CRYPTO",G,"10 coins via Binance"],["india","INDIA",AM,"20 NSE/BSE assets"],["commodities","COMMODITIES",LM,"10 global commodities"],["forex","FOREX",CY,"12 FX pairs via TD"],["stocks","STOCKS",B,"38 US equities via TD"]].map(function(m){
              return(
                <button key={m[0]} onClick={function(){setMarket(m[0]);}} style={{padding:"8px 18px",border:"1px solid "+(market===m[0]?m[2]:BD),background:market===m[0]?m[2]+"18":"transparent",color:market===m[0]?m[2]:MT,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:700}}>
                  {m[1]}<span style={{fontSize:8,color:MT,marginLeft:8,fontWeight:400}}>{m[3]}</span>
                </button>
              );
            })}
          </div>

          {/* CRYPTO market */}
          {market==="crypto"&&(
            <div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <div style={{fontSize:8.5,color:MT,letterSpacing:2,marginBottom:12}}>CRYPTO MARKET</div>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?520:"auto"}}>
                  <thead><tr>{["COIN","PRICE","24H","7D","MKT CAP","SIGNAL","ANALYZE"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                  <tbody>
                    {coins.map(function(c){
                      var cfg=COINS.find(function(x){return x.id===c.id;}),ch24=c.price_change_percentage_24h,ch7=c.price_change_percentage_7d_in_currency,qs=ch24>5?"BUY":ch24<-5?"SELL":"HOLD";
                      return(
                        <tr key={c.id} className="hr">
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:cfg?cfg.col:MT,borderRadius:2}}/><div><div style={{fontWeight:700,fontSize:11}}>{(c.symbol||"").toUpperCase()}</div><div style={{color:MT,fontSize:8}}>{c.name}</div></div></div></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:11}}>{fpr(c.current_price)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(ch24),fontWeight:700,fontSize:10}}>{fp(ch24)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(ch7),fontWeight:700,fontSize:10}}>{ch7?fp(ch7):"--"}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{fb(c.market_cap)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={qs} color={sc(qs)}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setCoin(cfg||COINS[0]);setMarket("crypto");setTab("analyze");}}>ANALYZE</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* FOREX market */}
          {market==="forex"&&(
            <div>
              {/* Filter by category */}
              <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
                {["all","major","india","commodity","cross"].map(function(f){
                  var col=f==="india"?AM:f==="commodity"?LM:f==="cross"?PU:G;
                  return <button key={f} onClick={function(){setFxFilter(f);}} style={{height:28,padding:"0 12px",border:"1px solid "+(fxFilter===f?col:BD),background:fxFilter===f?col+"18":"transparent",color:fxFilter===f?col:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{f==="all"?"ALL PAIRS":f.toUpperCase()}</button>;
                })}
              </div>
              {/* Key info banner */}
              <div style={{background:AM+"0d",border:"1px solid "+AM+"30",borderRadius:7,padding:"10px 14px",marginBottom:14,fontSize:9.5,color:MT,lineHeight:1.7}}>
                <b style={{color:AM}}>Forex Markets:</b> Major pairs (EUR/USD, GBP/USD, USD/JPY), India pairs (USD/INR, EUR/INR), Commodities (Gold XAU/USD, Silver XAG/USD). Data via Twelve Data API -- add your free API key for live prices (800 req/day free). USD/INR is especially relevant for Indian traders hedging currency exposure.
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?500:"auto"}}>
                  <thead><tr>{["PAIR","PRICE","24H","CATEGORY","TYPE","ANALYZE"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                  <tbody>
                    {FOREX.filter(function(f){return fxFilter==="all"||f.cat===fxFilter;}).map(function(f){
                      var q=fxQuote[f.id];
                      var price=q?q.price:FOREX_MOCK[f.id];
                      var change=q?q.change:FOREX_CHG[f.id];
                      var qs=change>0.5?"BUY":change<-0.5?"SELL":"HOLD";
                      var catCol=f.cat==="india"?AM:f.cat==="commodity"?LM:f.cat==="cross"?PU:G;
                      return(
                        <tr key={f.id} className="hr">
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:f.col,borderRadius:2}}/><div><div style={{fontWeight:800,fontSize:12}}>{f.sym}</div><div style={{color:MT,fontSize:8}}>{f.name}</div></div></div></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:12}}>{price?price.toFixed(f.id.includes("JPY")||f.id.includes("INR")?2:4):"-"}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(change),fontWeight:700,fontSize:10}}>{fp(change)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={f.cat.toUpperCase()} color={catCol}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={qs} color={sc(qs)}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setFxAsset(f);setMarket("forex");setTab("analyze");}}>ANALYZE</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Forex session clock */}
              <div style={{marginTop:14,background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                <div style={{fontSize:8.5,color:MT,marginBottom:12}}>FOREX MARKET SESSIONS (UTC)</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:10}}>
                  {(function(){
                    var h=new Date().getUTCHours();
                    var sessions=[
                      {name:"Sydney",open:22,close:7,col:"#00cc88"},
                      {name:"Tokyo",open:0,close:9,col:"#ff6600"},
                      {name:"London",open:8,close:17,col:"#3399ff"},
                      {name:"New York",open:13,close:22,col:"#cc4444"},
                    ];
                    return sessions.map(function(s){
                      var active=s.open<s.close?(h>=s.open&&h<s.close):(h>=s.open||h<s.close);
                      return(
                        <div key={s.name} style={{background:S3,border:"1px solid "+(active?s.col+"60":BD),borderRadius:6,padding:"10px 12px"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                            <span style={{fontWeight:700,fontSize:11}}>{s.name}</span>
                            <Tag label={active?"OPEN":"CLOSED"} color={active?s.col:MT}/>
                          </div>
                          <div style={{color:MT,fontSize:9}}>{s.open}:00 - {s.close}:00 UTC</div>
                          {active&&<div style={{color:s.col,fontSize:8.5,marginTop:4}}>Best liquidity for {s.name} pairs</div>}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* STOCKS market */}
          {market==="stocks"&&(
            <div>
              {/* Filter by sector */}
              <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
                {["all","Tech","Finance","Healthcare","Auto","Energy","Retail","ETF"].map(function(f){
                  return <button key={f} onClick={function(){setStFilter(f);}} style={{height:28,padding:"0 12px",border:"1px solid "+(stFilter===f?B:BD),background:stFilter===f?B+"18":"transparent",color:stFilter===f?B:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{f==="all"?"ALL":f}</button>;
                })}
              </div>
              {/* Info banner */}
              <div style={{background:B+"0d",border:"1px solid "+B+"30",borderRadius:7,padding:"10px 14px",marginBottom:14,fontSize:9.5,color:MT,lineHeight:1.7}}>
                <b style={{color:B}}>US Equities:</b> Magnificent 7 (AAPL, MSFT, NVDA, GOOGL, AMZN, META, TSLA) + major indices via SPY/QQQ ETFs. Data via Twelve Data API (800 req/day free). 15-min delay on free tier. Same RSI/MACD/EMA signals work identically on equities.
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?520:"auto"}}>
                  <thead><tr>{["TICKER","PRICE","24H","SECTOR","SIGNAL","ANALYZE"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                  <tbody>
                    {STOCKS.filter(function(s){return stFilter==="all"||s.sector===stFilter;}).map(function(s){
                      var q=stQuote[s.id];
                      var price=q?q.price:STOCKS_MOCK[s.id];
                      var change=q?q.change:STOCKS_CHG[s.id];
                      var qs=change>1?"BUY":change<-1?"SELL":"HOLD";
                      var sectorCol=s.sector==="Tech"?CY:s.sector==="Finance"?B:s.sector==="ETF"?G:s.sector==="Auto"?R:AM;
                      return(
                        <tr key={s.id} className="hr">
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:s.col,borderRadius:2}}/><div><div style={{fontWeight:800,fontSize:12}}>{s.sym}</div><div style={{color:MT,fontSize:8}}>{s.name}</div></div></div></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:12}}>${price?fd(price):"-"}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(change),fontWeight:700,fontSize:10}}>{fp(change)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={s.sector} color={sectorCol}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={qs} color={sc(qs)}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setStAsset(s);setMarket("stocks");setTab("analyze");}}>ANALYZE</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* US market hours */}
              <div style={{marginTop:14,background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                <div style={{fontSize:8.5,color:MT,marginBottom:10}}>US MARKET HOURS (IST)</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10}}>
                  {[
                    {label:"Pre-Market",time:"2:00 PM - 7:00 PM IST",desc:"Lower liquidity, wider spreads"},
                    {label:"Regular Session",time:"7:00 PM - 1:30 AM IST",desc:"Full liquidity, main action"},
                    {label:"After Hours",time:"1:30 AM - 5:30 AM IST",desc:"Earnings announcements here"},
                  ].map(function(s,i){
                    return(
                      <div key={i} style={{background:S3,borderRadius:6,padding:"10px 12px"}}>
                        <div style={{fontWeight:700,fontSize:10,marginBottom:3}}>{s.label}</div>
                        <div style={{color:B,fontSize:9.5,marginBottom:3}}>{s.time}</div>
                        <div style={{color:MT,fontSize:8.5}}>{s.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* INDIA MARKETS */}
          {market==="india"&&(
            <div>
              <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
                {["all","index","tech","bank","energy","fmcg","auto","pharma","nbfc"].map(function(f){
                  return <button key={f} onClick={function(){setIndiaFilter(f);}} style={{height:28,padding:"0 12px",border:"1px solid "+(indiaFilter===f?AM:BD),background:indiaFilter===f?AM+"18":"transparent",color:indiaFilter===f?AM:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{f.toUpperCase()}</button>;
                })}
              </div>
              <div style={{background:AM+"0d",border:"1px solid "+AM+"30",borderRadius:7,padding:"10px 14px",marginBottom:14,fontSize:9.5,color:MT,lineHeight:1.7}}>
                <b style={{color:AM}}>Indian Markets (NSE/BSE):</b> Nifty 50, Bank Nifty, Sensex indices + top 20 large-cap stocks. Real-time NSE data requires Zerodha Kite Connect (Rs 2000/mo) or Angel One SmartAPI (free). Current prices are simulated.
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?500:"auto"}}>
                  <thead><tr>{["SYMBOL","PRICE (INR)","24H","CATEGORY","EXCHANGE","ANALYZE"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                  <tbody>
                    {INDIA_ASSETS.filter(function(a){return indiaFilter==="all"||a.cat===indiaFilter;}).map(function(a){
                      var price=indiaQuote[a.id]?indiaQuote[a.id].price:INDIA_MOCK[a.id]||0;
                      var change=indiaQuote[a.id]?indiaQuote[a.id].change:INDIA_CHG[a.id]||0;
                      var qs=change>1?"BUY":change<-1?"SELL":"HOLD";
                      return(
                        <tr key={a.id} className="hr">
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:a.col,borderRadius:2}}/><div><div style={{fontWeight:800,fontSize:11}}>{a.sym}</div><div style={{color:MT,fontSize:8}}>{a.name}</div></div></div></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:12}}>Rs {fd(price,0)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(change),fontWeight:700,fontSize:10}}>{fp(change)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={a.cat.toUpperCase()} color={AM}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{a.exchange}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setOptAsset(a);setOptSpot(price);setTab("options");}}>OPTIONS</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COMMODITIES */}
          {market==="commodities"&&(
            <div>
              <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
                {["all","precious","energy","industrial","agri"].map(function(f){
                  return <button key={f} onClick={function(){setCommFilter(f);}} style={{height:28,padding:"0 12px",border:"1px solid "+(commFilter===f?LM:BD),background:commFilter===f?LM+"18":"transparent",color:commFilter===f?LM:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{f.toUpperCase()}</button>;
                })}
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?480:"auto"}}>
                  <thead><tr>{["COMMODITY","PRICE","24H","CATEGORY","SIGNAL","ANALYZE"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                  <tbody>
                    {COMMODITIES.filter(function(c){return commFilter==="all"||c.cat===commFilter;}).map(function(c){
                      var price=COMMODITY_MOCK[c.id]||0;
                      var change=COMMODITY_CHG[c.id]||0;
                      var qs=change>0.5?"BUY":change<-0.5?"SELL":"HOLD";
                      return(
                        <tr key={c.id} className="hr">
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:c.col,borderRadius:2}}/><div><div style={{fontWeight:800,fontSize:11}}>{c.sym}</div><div style={{color:MT,fontSize:8}}>{c.name}</div></div></div></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:12}}>{price>=1?"$"+fd(price,2):"$"+price.toFixed(4)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(change),fontWeight:700,fontSize:10}}>{fp(change)}</td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={c.cat.toUpperCase()} color={LM}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={qs} color={sc(qs)}/></td>
                          <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><button className="btn" onClick={function(){setCommAsset(c);setMarket("commodities");setTab("analyze");}}>ANALYZE</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Twelve Data API key setup */}
          <div style={{marginTop:16,background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
            <div style={{fontSize:8.5,color:MT,marginBottom:10}}>TWELVE DATA API KEY</div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
              <div style={{flex:1}}>
                <div style={{fontSize:8,color:MT,marginBottom:5}}>API KEY (free tier: 800 req/day - twelvedata.com)</div>
                <input type="text" value={988cdc675f844385b009c1bc02dbb538} placeholder="Enter your Twelve Data API key..." readOnly style={{width:"100%",height:34,color:988cdc675f844385b009c1bc02dbb538==="demo"?AM:G}}/>
              </div>
              <a href="https://twelvedata.com/pricing" target="_blank" rel="noopener noreferrer" style={{height:34,padding:"0 16px",background:B+"18",border:"1px solid "+B+"60",color:B,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:700,display:"flex",alignItems:"center",textDecoration:"none"}}>Get Free Key</a>
            </div>
            {988cdc675f844385b009c1bc02dbb538==="demo"&&<div style={{fontSize:9,color:AM,marginTop:8}}>Demo mode: Twelve Data returns sample data only. Sign up free at twelvedata.com for real Forex and Stock prices. Replace TD_KEY in the source code with your key.</div>}
          </div>
        </div>
      )}

      {/* ====== RISK LAB ====== */}
      {tab==="risklab"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1400,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:12}}>
            <div>
              <div style={{fontFamily:"Syne, sans-serif",color:TX,fontSize:15,fontWeight:800,letterSpacing:2}}>RISK LAB</div>
              <div style={{color:MT,fontSize:9.5,marginTop:3}}>Bloomberg-grade: VaR/CVaR, Factor Analysis, Vol Regime, Risk Decomposition, Drawdown Analytics, Portfolio Radar</div>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
              <select value={rlCoin.id} onChange={function(e){setRlCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{height:34,minWidth:170}}>
                {COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}
              </select>
              <button onClick={function(){loadRiskLab(rlCoin);}} className="btn" style={{height:34,background:G+"18",border:"1px solid "+G,color:G}}>{rlLoading?"ANALYZING...":"RUN ANALYSIS"}</button>
            </div>
          </div>

          {rlLoading&&<div style={{textAlign:"center",padding:80}}><Spin size={36}/><div style={{color:MT,marginTop:20,fontSize:12}}>Running institutional analysis on 90 days of data...</div><div style={{color:MT,fontSize:9.5,marginTop:8}}>VaR, CVaR, Drawdowns, Factor Scores, Regime Detection, Risk Decomposition</div></div>}

          {!rlLoading&&rlVaR&&(
            <div>
              {/* Sub-tabs */}
              <div style={{display:"flex",gap:5,marginBottom:18,flexWrap:"wrap",borderBottom:"1px solid "+BD,paddingBottom:12}}>
                {[{id:"overview",l:"OVERVIEW",c:G},{id:"factor",l:"FACTOR ANALYSIS",c:CY},{id:"var",l:"VaR / TAIL RISK",c:R},{id:"drawdown",l:"DRAWDOWN",c:AM},{id:"regime",l:"VOL REGIME",c:PU},{id:"decomp",l:"RISK DECOMP",c:B}].map(function(t){
                  return <button key={t.id} onClick={function(){setRlTab(t.id);}} style={{height:30,padding:"0 14px",border:"1px solid "+(rlTab===t.id?t.c:BD),background:rlTab===t.id?t.c+"18":"transparent",color:rlTab===t.id?t.c:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{t.l}</button>;
                })}
              </div>

              {/* OVERVIEW */}
              {rlTab==="overview"&&(
                <div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:20}}>
                    {[
                      {l:"VaR 95%",v:(rlVaR.var95*100).toFixed(2)+"%",c:R,sub:"Daily worst case"},
                      {l:"CVaR 95%",v:(rlVaR.cvar95*100).toFixed(2)+"%",c:R,sub:"Expected shortfall"},
                      {l:"Max Drawdown",v:rlDD?rlDD.maxDD.toFixed(1)+"%":"--",c:R,sub:"Peak-to-trough"},
                      {l:"Calmar Ratio",v:rlDD?rlDD.calmar.toFixed(2):"--",c:rlDD&&rlDD.calmar>1?G:rlDD&&rlDD.calmar>0.5?AM:R,sub:"Return/MaxDD"},
                      {l:"Vol Regime",v:rlRegime?rlRegime.regime:"--",c:rlRegime?rlRegime.col:MT,sub:"Current environment"},
                      {l:"Factor Score",v:rlFactors&&rlFactors.valid?rlFactors.overallScore+"/100":"--",c:rlFactors&&rlFactors.valid&&rlFactors.overallScore>60?G:AM,sub:"Overall quality"},
                      {l:"Skewness",v:rlVaR.skew.toFixed(3),c:rlVaR.skew<-0.5?R:G,sub:rlVaR.skew<0?"Left tail risk":"Right tail"},
                      {l:"Kurtosis",v:rlVaR.kurt.toFixed(2),c:rlVaR.kurt>4?R:AM,sub:rlVaR.kurt>3?"Fat tails":"Normal tails"},
                    ].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"10px 12px"}}><div style={{color:MT,fontSize:8,letterSpacing:1.5,marginBottom:5}}>{s.l}</div><div style={{color:s.c,fontSize:16,fontWeight:900,marginBottom:3}}>{s.v}</div><div style={{color:MT,fontSize:8}}>{s.sub}</div></div>;})}
                  </div>

                  <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:14,marginBottom:18}}>
                    {/* Quality Radar */}
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16,display:"flex",flexDirection:"column",alignItems:"center"}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:12}}>PORTFOLIO QUALITY RADAR</div>
                      {rlQuality&&<RadarChart data={rlQuality} size={185} col={G}/>}
                      <div style={{marginTop:10,display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center"}}>
                        {rlQuality&&rlQuality.map(function(d,i){var col2=d.value>66?G:d.value>33?AM:R;return <div key={i} style={{textAlign:"center"}}><div style={{color:col2,fontSize:11,fontWeight:800}}>{d.value}</div><div style={{color:MT,fontSize:7.5}}>{d.label}</div></div>;})}
                      </div>
                    </div>

                    {/* Regime */}
                    <div style={{background:S2,border:"2px solid "+(rlRegime?rlRegime.col:MT)+"60",borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>VOLATILITY REGIME</div>
                      {rlRegime&&(
                        <div>
                          <div style={{textAlign:"center",marginBottom:14}}>
                            <div style={{fontSize:24,fontWeight:900,color:rlRegime.col,marginBottom:6}}>{rlRegime.regime}</div>
                            <div style={{color:MT,fontSize:9,lineHeight:1.6,marginBottom:8}}>{rlRegime.desc}</div>
                            <Tag label={"BIAS: "+rlRegime.tradingBias} color={rlRegime.col}/>
                          </div>
                          {rlRegime.regimePct&&Object.entries(rlRegime.regimePct).map(function(entry){
                            var k=entry[0],v=entry[1];
                            var regCol={CALM:G,NORMAL:LM,ELEVATED:AM,STRESSED:"#ff6600",CRISIS:R}[k]||MT;
                            return <div key={k} style={{marginBottom:7}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}><span style={{fontSize:9,color:regCol,fontWeight:700}}>{k}</span><span style={{fontSize:9,color:MT}}>{v}%</span></div><div style={{background:BD,borderRadius:2,height:4,overflow:"hidden"}}><div style={{width:v+"%",height:"100%",background:regCol}}/></div></div>;
                          })}
                          <div style={{marginTop:10,display:"flex",justifyContent:"space-around",fontSize:9}}>
                            <div style={{textAlign:"center"}}><div style={{color:MT}}>RV20D</div><div style={{color:rlRegime.col,fontWeight:800}}>{rlRegime.rv20.toFixed(0)}%</div></div>
                            <div style={{textAlign:"center"}}><div style={{color:MT}}>RV60D</div><div style={{color:TX,fontWeight:800}}>{rlRegime.rv60.toFixed(0)}%</div></div>
                            <div style={{textAlign:"center"}}><div style={{color:MT}}>TREND</div><div style={{color:rlRegime.volTrend==="RISING"?R:G,fontWeight:800}}>{rlRegime.volTrend}</div></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Risk Decomp */}
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>RISK DECOMPOSITION</div>
                      {rlDecomp&&rlDecomp.components.map(function(c,i){
                        return <div key={i} style={{marginBottom:10}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:9.5,color:TX}}>{c.name}</span><span style={{color:c.col,fontWeight:700,fontSize:11}}>{c.pct}%</span></div><div style={{background:BD,borderRadius:2,height:5,overflow:"hidden"}}><div style={{width:c.pct+"%",height:"100%",background:c.col}}/></div><div style={{color:MT,fontSize:8,marginTop:2}}>{c.desc}</div></div>;
                      })}
                      {rlDecomp&&<div style={{marginTop:12,padding:"8px 10px",background:S3,borderRadius:5}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{color:MT,fontSize:9}}>Risk Budget Used</span><span style={{color:rlDecomp.riskBudgetUsed>80?R:AM,fontWeight:700}}>{rlDecomp.riskBudgetUsed}%</span></div><div style={{background:BD,borderRadius:3,height:7,overflow:"hidden"}}><div style={{width:rlDecomp.riskBudgetUsed+"%",height:"100%",background:"linear-gradient(90deg,"+G+","+AM+","+R+")"}}/></div></div>}
                    </div>
                  </div>

                  {/* Return distribution */}
                  {rlDist.length>0&&(
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:6}}>RETURN DISTRIBUTION -- NORMAL vs ACTUAL (FAT TAILS)</div>
                      <div style={{display:"flex",gap:20,flexWrap:"wrap",marginBottom:10}}>
                        <span style={{fontSize:9,color:MT}}>Skew: <b style={{color:rlVaR.skew<-0.5?R:G}}>{rlVaR.skew.toFixed(3)}</b></span>
                        <span style={{fontSize:9,color:MT}}>Kurtosis: <b style={{color:rlVaR.kurt>4?R:AM}}>{rlVaR.kurt.toFixed(2)}</b></span>
                        <span style={{fontSize:9,color:MT}}>Jarque-Bera: <b style={{color:rlVaR.jarqueBera>10?R:G}}>{rlVaR.jarqueBera.toFixed(1)}</b></span>
                        <span style={{fontSize:9,color:MT}}>Tail Ratio: <b style={{color:TX}}>{rlVaR.tailRatio.toFixed(2)}</b></span>
                      </div>
                      <ResponsiveContainer width="100%" height={isMobile?140:180}>
                        <ComposedChart data={rlDist}>
                          <XAxis dataKey="x" tick={{fill:MT,fontSize:7}} tickLine={false} axisLine={false} tickFormatter={function(v){return v.toFixed(1)+"%";}}/>
                          <YAxis hide/>
                          <CartesianGrid strokeDasharray="3 3" stroke={BD} opacity={0.4}/>
                          <Tooltip content={<CTip/>}/>
                          <ReferenceLine x={parseFloat((rlVaR.var95*100).toFixed(2))} stroke={R} strokeWidth={2} strokeDasharray="5 3"/>
                          <Area type="monotone" dataKey="normal" stroke={B} strokeWidth={1.5} fill={B+"15"} dot={false} name="Normal"/>
                          <Area type="monotone" dataKey="actual" stroke={AM} strokeWidth={2} fill={AM+"22"} dot={false} name="Actual"/>
                        </ComposedChart>
                      </ResponsiveContainer>
                      <div style={{display:"flex",gap:16,marginTop:6,fontSize:9}}>
                        <span style={{color:B}}>Blue = Normal distribution</span>
                        <span style={{color:AM}}>Amber = Actual returns</span>
                        <span style={{color:R}}>Red line = VaR 95% threshold</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* FACTOR ANALYSIS */}
              {rlTab==="factor"&&rlFactors&&rlFactors.valid&&(
                <div>
                  <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"2fr 1fr",gap:16,marginBottom:18}}>
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>FACTOR EXPOSURE -- {rlCoin.sym}</div>
                      <div style={{display:"flex",gap:24,marginBottom:14}}>
                        <div><div style={{color:MT,fontSize:8}}>OVERALL</div><div style={{color:rlFactors.overallScore>60?G:rlFactors.overallScore>40?AM:R,fontSize:32,fontWeight:900}}>{rlFactors.overallScore}</div><div style={{color:MT,fontSize:8}}>/100</div></div>
                        <div><div style={{color:MT,fontSize:8}}>BETA</div><div style={{color:Math.abs(rlFactors.beta)>1.5?R:AM,fontSize:32,fontWeight:900}}>{rlFactors.beta}</div></div>
                        <div><div style={{color:MT,fontSize:8}}>MKT CORR</div><div style={{color:Math.abs(rlFactors.mktCorr)>0.7?R:AM,fontSize:32,fontWeight:900}}>{(rlFactors.mktCorr*100).toFixed(0)}%</div></div>
                      </div>
                      {rlFactors.factors.map(function(f,i){
                        var barCol=f.score>60?G:f.score>35?AM:R;
                        var sigCol=f.signal.includes("BULL")||f.signal.includes("LIQUID")||f.signal.includes("UNDER")||f.signal.includes("HIGH")?G:f.signal.includes("BEAR")||f.signal.includes("AVOID")||f.signal.includes("ILL")||f.signal.includes("OVER")?R:AM;
                        return(
                          <div key={i} style={{marginBottom:14}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                              <div><span style={{fontWeight:700,fontSize:11}}>{f.name}</span><span style={{color:MT,fontSize:9,marginLeft:8}}>{f.desc}</span></div>
                              <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{color:MT,fontSize:9}}>{f.val}</span><Tag label={f.signal} color={sigCol}/><span style={{color:barCol,fontWeight:800,fontSize:14,minWidth:26,textAlign:"right"}}>{f.score}</span></div>
                            </div>
                            <div style={{background:BD,borderRadius:3,height:7,overflow:"hidden"}}><div style={{width:f.score+"%",height:"100%",background:"linear-gradient(90deg,"+barCol+"70,"+barCol+")",transition:"width 1.2s ease"}}/></div>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:12}}>
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,display:"flex",flexDirection:"column",alignItems:"center"}}>
                        <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:10}}>QUALITY RADAR</div>
                        {rlQuality&&<RadarChart data={rlQuality} size={185} col={CY}/>}
                      </div>
                      <div style={{background:S2,border:"1px solid "+CY+"30",borderRadius:7,padding:12,fontSize:9,color:MT,lineHeight:1.7}}>
                        <b style={{color:CY}}>Crypto Factors:</b> Momentum (1M/3M), Low Vol (inverse - lower is better), Liquidity (volume consistency), Carry (EMA alignment), Value (ATH discount), Quality (Sharpe-like). Beta vs top-5 coin average.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VaR / TAIL RISK */}
              {rlTab==="var"&&rlVaR&&(
                <div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:12,marginBottom:18}}>
                    {[
                      {l:"VaR 95%",v:(rlVaR.var95*100).toFixed(3)+"%",c:AM,sub:"1-day loss not exceeded 95% of time"},
                      {l:"VaR 99%",v:(rlVaR.var99*100).toFixed(3)+"%",c:R,sub:"1-day loss not exceeded 99% of time"},
                      {l:"CVaR 95%",v:(rlVaR.cvar95*100).toFixed(3)+"%",c:R,sub:"Expected loss when VaR is breached"},
                      {l:"CVaR 99%",v:(rlVaR.cvar99*100).toFixed(3)+"%",c:R,sub:"Average of worst 1% scenarios"},
                      {l:"Worst Day",v:(rlVaR.worstDay*100).toFixed(2)+"%",c:R,sub:"Maximum historical 1-day loss"},
                      {l:"Best Day",v:(rlVaR.bestDay*100).toFixed(2)+"%",c:G,sub:"Maximum historical 1-day gain"},
                    ].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+s.c+"40",borderRadius:7,padding:14}}><div style={{color:MT,fontSize:8,marginBottom:6}}>{s.l}</div><div style={{color:s.c,fontSize:20,fontWeight:900,marginBottom:4}}>{s.v}</div><div style={{color:MT,fontSize:8.5,lineHeight:1.55}}>{s.sub}</div></div>;})}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:12,marginBottom:18}}>
                    {[
                      {l:"Skewness",v:rlVaR.skew.toFixed(4),c:rlVaR.skew<-0.5?R:G,desc:rlVaR.skew<-0.5?"Left tail -- losses > gains":"Near symmetric"},
                      {l:"Excess Kurtosis",v:(rlVaR.kurt-3).toFixed(4),c:rlVaR.kurt>4?R:AM,desc:rlVaR.kurt>4?"Fat tails -- extreme events common":"Near normal"},
                      {l:"Jarque-Bera",v:rlVaR.jarqueBera.toFixed(2),c:rlVaR.jarqueBera>10?R:G,desc:rlVaR.jarqueBera>10?"Non-normal confirmed":"Approximately normal"},
                      {l:"Tail Ratio",v:rlVaR.tailRatio.toFixed(3),c:rlVaR.tailRatio>2?R:AM,desc:rlVaR.tailRatio>2?"Extreme tail severity":"Moderate tail risk"},
                    ].map(function(s,i){return <div key={i} style={{background:S3,border:"1px solid "+BD,borderRadius:6,padding:12}}><div style={{color:MT,fontSize:8,marginBottom:4}}>{s.l}</div><div style={{color:s.c,fontSize:18,fontWeight:800,marginBottom:5}}>{s.v}</div><div style={{color:MT,fontSize:8.5,lineHeight:1.6}}>{s.desc}</div></div>;})}
                  </div>
                  {rlDist.length>0&&<div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}><div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:10}}>RETURN DISTRIBUTION -- FAT TAIL ANALYSIS</div><ResponsiveContainer width="100%" height={isMobile?150:220}><ComposedChart data={rlDist}><XAxis dataKey="x" tick={{fill:MT,fontSize:8}} tickLine={false} axisLine={false} tickFormatter={function(v){return v.toFixed(1)+"%";}}/><YAxis hide/><CartesianGrid strokeDasharray="3 3" stroke={BD} opacity={0.4}/><Tooltip content={<CTip/>}/><ReferenceLine x={parseFloat((rlVaR.var95*100).toFixed(2))} stroke={R} strokeWidth={2} strokeDasharray="5 3"/><ReferenceLine x={parseFloat((rlVaR.var99*100).toFixed(2))} stroke={R} strokeWidth={1} strokeDasharray="3 2" opacity={0.5}/><Area type="monotone" dataKey="normal" stroke={B} strokeWidth={1.5} fill={B+"18"} dot={false} name="Normal Dist"/><Area type="monotone" dataKey="actual" stroke={AM} strokeWidth={2} fill={AM+"25"} dot={false} name="Actual Returns"/></ComposedChart></ResponsiveContainer><div style={{display:"flex",gap:16,marginTop:8,fontSize:9,color:MT}}><span>Blue = Normal Distribution</span><span>Amber = Actual Returns</span><span>Red = VaR95/99 thresholds</span></div></div>}
                </div>
              )}

              {/* DRAWDOWN */}
              {rlTab==="drawdown"&&rlDD&&(
                <div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:18}}>
                    {[
                      {l:"MAX DRAWDOWN",v:rlDD.maxDD.toFixed(2)+"%",c:R,sub:"Worst peak-to-trough"},
                      {l:"AVG DRAWDOWN",v:rlDD.avgDD.toFixed(2)+"%",c:AM,sub:"Mean drawdown depth"},
                      {l:"CURRENT DRAWDOWN",v:rlDD.currentDD.toFixed(2)+"%",c:rlDD.currentDD<-10?R:rlDD.currentDD<-5?AM:G,sub:"From recent peak"},
                      {l:"CALMAR RATIO",v:rlDD.calmar.toFixed(3),c:rlDD.calmar>1?G:rlDD.calmar>0.5?AM:R,sub:"Ann.Return / MaxDD"},
                      {l:"DRAWDOWN COUNT",v:rlDD.drawdownCount,c:MT,sub:"Number of >0.5% DDs"},
                      {l:"AVG RECOVERY",v:rlDD.recoveryDays+" days",c:B,sub:"Estimated recovery time"},
                      {l:"TOTAL RETURN (90D)",v:rlDD.totalReturn.toFixed(2)+"%",c:pc(rlDD.totalReturn),sub:"Full period return"},
                    ].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"10px 12px"}}><div style={{color:MT,fontSize:7.5,letterSpacing:1.2,marginBottom:5}}>{s.l}</div><div style={{color:s.c,fontSize:16,fontWeight:900,marginBottom:3}}>{s.v}</div><div style={{color:MT,fontSize:8}}>{s.sub}</div></div>;})}
                  </div>
                  {rlDD.underwater&&rlDD.underwater.length>0&&<div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,marginBottom:16}}><div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:6}}>UNDERWATER EQUITY CURVE (DRAWDOWN FROM PEAK)</div><div style={{color:MT,fontSize:8.5,marginBottom:10}}>How far below the high-water mark the asset sits at each point. Deeper and longer = worse drawdown environment.</div><ResponsiveContainer width="100%" height={isMobile?130:200}><ComposedChart data={rlDD.underwater.map(function(v,i){return{day:i,dd:parseFloat(v.toFixed(2))};})}><XAxis dataKey="day" tick={{fill:MT,fontSize:7}} tickLine={false} axisLine={false} tickFormatter={function(v){return "D"+v;}}/><YAxis tick={{fill:MT,fontSize:7}} tickLine={false} axisLine={false} tickFormatter={function(v){return v.toFixed(0)+"%";}}/><CartesianGrid strokeDasharray="3 3" stroke={BD} opacity={0.4}/><Tooltip content={<CTip/>}/><ReferenceLine y={0} stroke={G} strokeDasharray="3 2" opacity={0.5}/><ReferenceLine y={rlDD.maxDD} stroke={R} strokeDasharray="4 2" strokeWidth={1.5}/><Area type="monotone" dataKey="dd" stroke={R} fill={R+"20"} strokeWidth={1.5} dot={false} name="Drawdown %"/></ComposedChart></ResponsiveContainer><div style={{marginTop:8,display:"flex",gap:16,fontSize:9,color:MT}}><span>Max: <b style={{color:R}}>{rlDD.maxDD.toFixed(2)}%</b></span><span>Current: <b style={{color:rlDD.currentDD<-5?R:G}}>{rlDD.currentDD.toFixed(2)}%</b></span><span>Calmar: <b style={{color:rlDD.calmar>1?G:AM}}>{rlDD.calmar.toFixed(2)}</b></span></div></div>}
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                    <div style={{fontSize:9,color:MT,marginBottom:12}}>CALMAR RATIO GUIDE</div>
                    {[{range:">3.0",l:"EXCELLENT",c:G,d:"Return far exceeds drawdown risk. Elite performance."},{range:"1.0-3.0",l:"GOOD",c:LM,d:"Healthy balance of return vs risk."},{range:"0.5-1.0",l:"ACCEPTABLE",c:AM,d:"Moderate risk-adjusted returns."},{range:"<0.5",l:"POOR",c:R,d:"Drawdowns are large relative to returns."}].map(function(s,i){
                      var curr=(rlDD.calmar>3&&s.range===">3.0")||(rlDD.calmar>=1&&rlDD.calmar<=3&&s.range==="1.0-3.0")||(rlDD.calmar>=0.5&&rlDD.calmar<1&&s.range==="0.5-1.0")||(rlDD.calmar<0.5&&s.range==="<0.5");
                      return <div key={i} style={{display:"flex",gap:12,padding:"9px 0",borderBottom:"1px solid "+BD,background:curr?s.c+"08":"transparent"}}><span style={{minWidth:58,color:s.c,fontWeight:700,fontSize:10}}>{s.range}</span><Tag label={s.l+(curr?" &lt;- NOW":"")} color={s.c}/><span style={{color:MT,fontSize:9.5,flex:1}}>{s.d}</span></div>;
                    })}
                  </div>
                </div>
              )}

              {/* VOL REGIME */}
              {rlTab==="regime"&&rlRegime&&(
                <div>
                  <div style={{background:S2,border:"2px solid "+rlRegime.col+"80",borderRadius:12,padding:28,marginBottom:18,textAlign:"center"}}>
                    <div style={{fontSize:9,color:MT,letterSpacing:3,marginBottom:12}}>CURRENT VOLATILITY REGIME</div>
                    <div style={{fontSize:60,fontWeight:900,color:rlRegime.col,textShadow:"0 0 40px "+rlRegime.col+"40",lineHeight:1,marginBottom:12}}>{rlRegime.regime}</div>
                    <div style={{color:TX,fontSize:12,marginBottom:16,maxWidth:500,margin:"0 auto 16px"}}>{rlRegime.desc}</div>
                    <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
                      <div style={{padding:"8px 20px",background:rlRegime.col+"18",border:"1px solid "+rlRegime.col+"40",borderRadius:6}}><div style={{color:MT,fontSize:9}}>BIAS</div><div style={{color:rlRegime.col,fontWeight:800}}>{rlRegime.tradingBias}</div></div>
                      <div style={{padding:"8px 20px",background:S3,border:"1px solid "+BD,borderRadius:6}}><div style={{color:MT,fontSize:9}}>RV 20D</div><div style={{color:TX,fontWeight:800}}>{rlRegime.rv20.toFixed(1)}%</div></div>
                      <div style={{padding:"8px 20px",background:S3,border:"1px solid "+BD,borderRadius:6}}><div style={{color:MT,fontSize:9}}>VOL TREND</div><div style={{color:rlRegime.volTrend==="RISING"?R:G,fontWeight:800}}>{rlRegime.volTrend}</div></div>
                    </div>
                  </div>
                  <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16}}>
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>REGIME HISTORY (90D)</div>
                      {rlRegime.regimePct&&Object.entries(rlRegime.regimePct).map(function(entry){
                        var k=entry[0],v=entry[1];
                        var regCol={CALM:G,NORMAL:LM,ELEVATED:AM,STRESSED:"#ff6600",CRISIS:R}[k]||MT;
                        return <div key={k} style={{marginBottom:12}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><div style={{display:"flex",gap:6,alignItems:"center"}}><span style={{fontWeight:k===rlRegime.regime?800:400,fontSize:11,color:k===rlRegime.regime?regCol:TX}}>{k}</span>{k===rlRegime.regime&&<Tag label="CURRENT" color={regCol}/>}</div><span style={{fontWeight:700,color:regCol,fontSize:12}}>{v}%</span></div><div style={{background:BD,borderRadius:3,height:8,overflow:"hidden"}}><div style={{width:v+"%",height:"100%",background:regCol,borderRadius:3}}/></div></div>;
                      })}
                    </div>
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>STRATEGY PER REGIME</div>
                      {[{r:"CALM",c:G,b:"TREND FOLLOWING",s:["EMA crossovers work best","Add carry trades","Sell volatility (options)","Full position size"]},{r:"NORMAL",c:LM,b:"BALANCED",s:["All strategies valid","Standard sizing","Neutral options stance"]},{r:"ELEVATED",c:AM,b:"MEAN REVERSION",s:["RSI extremes more reliable","Fade breakouts","Reduce size 40%"]},{r:"STRESSED",c:"#ff6600",b:"DEFENSIVE",s:["Small size only (35%)","High conviction only","Hedge longs"]},{r:"CRISIS",c:R,b:"CAPITAL PRESERVATION",s:["Close positions","Max cash","Wait for normalization"]}].map(function(s,i){
                        var isCurr=s.r===rlRegime.regime;
                        return <div key={i} style={{marginBottom:8,padding:"9px 12px",background:isCurr?s.c+"10":S3,border:"1px solid "+(isCurr?s.c+"40":BD),borderRadius:6}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:isCurr?8:0}}><div style={{display:"flex",gap:6,alignItems:"center"}}><span style={{color:s.c,fontWeight:700,fontSize:10}}>{s.r}</span>{isCurr&&<Tag label="YOU ARE HERE" color={s.c}/>}</div><span style={{color:MT,fontSize:8.5}}>Bias: {s.b}</span></div>{isCurr&&s.s.map(function(st,j){return <div key={j} style={{display:"flex",gap:5,marginBottom:3}}><span style={{color:s.c,fontSize:9}}>></span><span style={{color:TX,fontSize:9.5}}>{st}</span></div>;})}</div>;
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* RISK DECOMP */}
              {rlTab==="decomp"&&rlDecomp&&(
                <div>
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:20,marginBottom:18}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:12}}>
                      <div><div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:4}}>RISK BUDGET UTILIZATION</div><div style={{color:rlDecomp.riskBudgetUsed>80?R:rlDecomp.riskBudgetUsed>60?AM:G,fontSize:40,fontWeight:900}}>{rlDecomp.riskBudgetUsed}%</div><div style={{color:MT,fontSize:9.5}}>Total Annualized Volatility: <b style={{color:TX}}>{rlDecomp.totalVol.toFixed(1)}%</b></div></div>
                      <div style={{textAlign:"right"}}><div style={{color:MT,fontSize:9}}>SYSTEMATIC</div><div style={{color:R,fontSize:24,fontWeight:800}}>{rlDecomp.systematic.toFixed(0)}%</div><div style={{color:MT,fontSize:9,marginTop:8}}>IDIOSYNCRATIC</div><div style={{color:B,fontSize:24,fontWeight:800}}>{rlDecomp.idiosyncratic.toFixed(0)}%</div></div>
                    </div>
                    <div style={{background:BD,borderRadius:6,height:14,overflow:"hidden",marginBottom:8}}><div style={{width:rlDecomp.riskBudgetUsed+"%",height:"100%",background:"linear-gradient(90deg,"+G+" 0%,"+AM+" 60%,"+R+" 100%)",borderRadius:6}}/></div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:9,color:MT}}><span style={{color:G}}>LOW RISK</span><span style={{color:AM}}>MEDIUM</span><span style={{color:R}}>HIGH RISK</span></div>
                  </div>
                  <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"2fr 1fr",gap:16}}>
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                      <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:16}}>RISK CONTRIBUTION BY SOURCE</div>
                      {rlDecomp.components.map(function(c,i){
                        return <div key={i} style={{marginBottom:16}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><div><span style={{fontWeight:700,fontSize:12}}>{c.name}</span><div style={{color:MT,fontSize:8.5,marginTop:2}}>{c.desc}</div></div><div style={{textAlign:"right"}}><div style={{color:c.col,fontSize:24,fontWeight:900}}>{c.pct}%</div></div></div><div style={{background:BD,borderRadius:3,height:10,overflow:"hidden"}}><div style={{width:c.pct+"%",height:"100%",background:c.col,borderRadius:3}}/></div></div>;
                      })}
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:12}}>
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,display:"flex",flexDirection:"column",alignItems:"center"}}>
                        <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:10}}>RISK RADAR</div>
                        <RadarChart data={rlDecomp.components.map(function(c){return{label:c.name.split(" ")[0].toUpperCase(),value:c.pct};})} size={185} col={R}/>
                      </div>
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:12,fontSize:9.5,color:MT,lineHeight:1.8}}>
                        {rlDecomp.riskBudgetUsed>80?"High risk budget. Reduce position size or add hedges.":rlDecomp.riskBudgetUsed>60?"Moderate risk. Monitor closely.":"Risk within acceptable limits."}
                        {" Systematic risk ("+rlDecomp.systematic.toFixed(0)+"%) follows broad market and cannot be diversified. Idiosyncratic risk ("+rlDecomp.idiosyncratic.toFixed(0)+"%) is "+rlCoin.sym+"-specific and can be reduced via position sizing."}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {!rlLoading&&!rlVaR&&(
            <div style={{textAlign:"center",padding:80,color:MT}}>
              <div style={{fontSize:48,marginBottom:20}}></div>
              <div style={{fontSize:14,marginBottom:12,color:TX}}>Select a coin and click RUN ANALYSIS</div>
              <div style={{fontSize:10,maxWidth:500,margin:"0 auto",lineHeight:1.8}}>Computes VaR, CVaR, Drawdown, Factor Analysis, Volatility Regime, Risk Decomposition from 90 days of Binance candle data. Zero extra APIs needed.</div>
            </div>
          )}
        </div>
      )}

      {/* ====== ANALYZER ====== */}
      {tab==="analyze"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1500,margin:"0 auto"}} className="fu">
          <div className="cm" style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
            {/* Market type selector */}
            <div style={{display:"flex",gap:5}}>
              {[["crypto","CRYPTO",G],["forex","FOREX",AM],["stocks","STOCKS",B]].map(function(m){
                return <button key={m[0]} onClick={function(){setMarket(m[0]);}} style={{height:36,padding:"0 14px",border:"1px solid "+(market===m[0]?m[2]:BD),background:market===m[0]?m[2]+"18":"transparent",color:market===m[0]?m[2]:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:800}}>{m[1]}</button>;
              })}
            </div>
            {/* Asset selector based on market */}
            {market==="crypto"&&<select value={coin.id} onChange={function(e){setCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} className="fm" style={{height:36,minWidth:isMobile?"100%":200}}>{COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}</select>}
            {market==="forex"&&<select value={fxAsset.id} onChange={function(e){setFxAsset(FOREX.find(function(f){return f.id===e.target.value;})||FOREX[0]);}} className="fm" style={{height:36,minWidth:isMobile?"100%":220}}>{FOREX.map(function(f){return <option key={f.id} value={f.id}>{f.name} ({f.sym})</option>;})}</select>}
            {market==="stocks"&&<select value={stAsset.id} onChange={function(e){setStAsset(STOCKS.find(function(s){return s.id===e.target.value;})||STOCKS[0]);}} className="fm" style={{height:36,minWidth:isMobile?"100%":220}}>{STOCKS.map(function(s){return <option key={s.id} value={s.id}>{s.name} ({s.sym}) - {s.sector}</option>;})}</select>}
            {/* ALL 6 TIMEFRAME BUTTONS */}
            <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
              {TF.map(function(t){
                return(
                  <button key={t.id} onClick={function(){setTf(t);}} style={{height:34,padding:"0 10px",border:"1px solid "+(tf.id===t.id?G:BD),background:tf.id===t.id?G+"12":"transparent",color:tf.id===t.id?G:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:700,position:"relative"}}>
                    {t.label}
                    {t.intraday&&<span style={{position:"absolute",top:-6,right:-4,background:CY,color:"#000",fontSize:5.5,fontWeight:800,padding:"1px 3px",borderRadius:3}}>LIVE</span>}
                  </button>
                );
              })}
            </div>
            {(function(){
              if(market==="crypto"&&mkt) return <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:"50%",background:coin.col,boxShadow:"0 0 8px "+coin.col}}/><span style={{fontSize:18,fontWeight:800}}>{fpr(mkt.current_price)}</span><span style={{fontSize:12,fontWeight:700,color:pc(mkt.price_change_percentage_24h)}}>{fp(mkt.price_change_percentage_24h)}</span></div>;
              if(market==="forex"){ var q=fxQuote[fxAsset.id]; return <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:"50%",background:fxAsset.col,boxShadow:"0 0 8px "+fxAsset.col}}/><span style={{fontSize:18,fontWeight:800}}>{q?fpr(q.price):fpr(FOREX_MOCK[fxAsset.id])}</span>{q&&<span style={{fontSize:12,fontWeight:700,color:pc(q.change)}}>{fp(q.change)}</span>}</div>; }
              if(market==="stocks"){ var q2=stQuote[stAsset.id]; return <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:"50%",background:stAsset.col,boxShadow:"0 0 8px "+stAsset.col}}/><span style={{fontSize:18,fontWeight:800}}>{q2?fpr(q2.price):"$"+fd(STOCKS_MOCK[stAsset.id])}</span>{q2&&<span style={{fontSize:12,fontWeight:700,color:pc(q2.change)}}>{fp(q2.change)}</span>}</div>; }
              return null;
            })()}
            {ta.valid&&<Tag label={ta.bull+" BULL"} color={G}/>}
            {ta.valid&&<Tag label={ta.bear+" BEAR"} color={R}/>}
            <button onClick={doAnalysis} disabled={aiLoad||loadChart||!ta.valid} className="fm" style={{marginLeft:isMobile?0:"auto",background:G+"12",border:"1px solid "+G,color:G,padding:"10px 24px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:800,letterSpacing:2,opacity:(aiLoad||loadChart||!ta.valid)?0.5:1}}>
              {aiLoad?"ANALYZING...":analysis?"RE-ANALYZE":"DEEP ANALYSIS"}
            </button>
          </div>
          {chartErr?(
            <div style={{background:S2,border:"1px solid "+R+"40",borderRadius:8,padding:24,textAlign:"center"}}><div style={{color:R,marginBottom:12}}>{chartErr}</div><button onClick={loadChartFn} className="btn">Retry</button></div>
          ):(
            <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 300px",gap:16}}>
              <div style={{display:"flex",flexDirection:"column",gap:12}}>
                {/* Candle chart */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:14}}>
                  <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap",alignItems:"center"}}>
                    <span style={{fontSize:8.5,color:MT}}>
                      {market==="crypto"?coin.sym:market==="forex"?fxAsset.sym:stAsset.sym} - {tf.label} ({tf.desc})
                      {tf.intraday?" - INTRADAY":""}
                      {market==="forex"&&<span style={{marginLeft:6,color:AM}}>FOREX</span>}
                      {market==="stocks"&&<span style={{marginLeft:6,color:B}}>US EQUITY</span>}
                    </span>
                    {loadChart&&<Spin/>}
                    <div style={{marginLeft:"auto",display:"flex",gap:4,flexWrap:"wrap"}}>
                      <button onClick={panLeft} style={{background:S3,border:"1px solid "+BD,color:MT,width:28,height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>{"<"}</button>
                      <button onClick={zoomIn} style={{background:S3,border:"1px solid "+BD,color:MT,width:28,height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>{"+"}</button>
                      <button onClick={zoomOut} style={{background:S3,border:"1px solid "+BD,color:MT,width:28,height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>{"-"}</button>
                      <button onClick={panRight} style={{background:S3,border:"1px solid "+BD,color:MT,width:28,height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>{">"}</button>
                      <button onClick={function(){setZoomStart(0);setZoomEnd(null);}} style={{background:S3,border:"1px solid "+BD,color:MT,padding:"0 8px",height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9}}>RESET</button>
                      <button onClick={function(){setDrawMode(function(d){return !d;});setPendingPt(null);}} style={{background:drawMode?AM+"22":S3,border:"1px solid "+(drawMode?AM:BD),color:drawMode?AM:MT,padding:"0 9px",height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:drawMode?700:400}}>{drawMode?(pendingPt?"CLICK 2":"CLICK 1"):"DRAW"}</button>
                      {trendlines.length>0&&<button onClick={function(){setTrendlines([]);setPendingPt(null);setDrawMode(false);}} style={{background:S3,border:"1px solid "+BD,color:R,padding:"0 8px",height:24,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9}}>CLR</button>}
                    </div>
                  </div>
                  {candles.length>0&&<div style={{fontSize:8,color:MT,marginBottom:6}}>Showing {visCandles.length} of {candles.length} candles{tf.intraday?" | Auto-refreshes every minute":""}</div>}
                  <CandleChart candles={visCandles} inds={visInds} support={ta.support} resistance={ta.resistance} trendlines={trendlines} drawMode={drawMode} onChartClick={function(coords){if(!pendingPt){setPendingPt(coords);}else{setTrendlines(function(p){return p.concat([{x1:pendingPt.vbX,y1:pendingPt.vbY,x2:coords.vbX,y2:coords.vbY}]);});setPendingPt(null);}}} h={isMobile?190:240}/>
                  <div style={{display:"flex",gap:10,marginTop:8,flexWrap:"wrap"}}>
                    {[{c:G,l:"Bull"},{c:R,l:"Bear"},{c:B,l:"EMA20"},{c:AM,l:"EMA50"},{c:PU,l:"EMA200"},{c:CY,l:"VWAP"},{c:MT,l:"BB"}].map(function(x,i){return <div key={i} style={{display:"flex",alignItems:"center",gap:4,fontSize:8,color:MT}}><div style={{width:10,height:1.5,background:x.c}}/>{x.l}</div>;})}
                  </div>
                </div>
                {/* RSI + WR */}
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  {[{title:"RSI (14)",key:"rsi",val:ta.rsi,col:PU,dom:[0,100],refs:[{y:70,c:R},{y:30,c:G}]},{title:"WILLIAMS %R",key:"wr",val:ta.wr,col:CY,dom:[-100,0],refs:[{y:-80,c:G},{y:-20,c:R}]}].map(function(item){
                    return(
                      <div key={item.key} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:10}}>
                        <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}><span style={{fontSize:8.5,color:MT}}>{item.title}</span><span style={{fontSize:11,fontWeight:700,color:item.col}}>{item.val!=null?item.val.toFixed(2):"--"}</span></div>
                        {!loadChart&&visSubData.length>0&&(<ResponsiveContainer width="100%" height={isMobile?70:85}><ComposedChart data={visSubData}><YAxis domain={item.dom} tick={{fill:MT,fontSize:7}} width={26} ticks={item.refs.map(function(r){return r.y;})}/><Tooltip content={<CTip/>}/>{item.refs.map(function(r,i){return <ReferenceLine key={i} y={r.y} stroke={r.c} strokeDasharray="3 2" strokeOpacity={0.5}/>;})}<Line type="monotone" dataKey={item.key} stroke={item.col} strokeWidth={1.5} dot={false} name={item.title}/></ComposedChart></ResponsiveContainer>)}
                      </div>
                    );
                  })}
                </div>
                {/* MACD */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:10}}>
                  <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:8}}><span style={{fontSize:8.5,color:MT}}>MACD (12,26,9)</span><span style={{fontSize:11,fontWeight:700,color:(ta.macdH||0)>0?G:R}}>{ta.macdH!=null?ta.macdH.toFixed(5):"--"}</span><Tag label={(ta.macdH||0)>0?"BULL":"BEAR"} color={(ta.macdH||0)>0?G:R}/></div>
                  {!loadChart&&visSubData.length>0&&(<ResponsiveContainer width="100%" height={isMobile?80:90}><ComposedChart data={visSubData} margin={{top:0,right:4,bottom:0,left:0}}><YAxis tick={{fill:MT,fontSize:7}} width={44} tickFormatter={function(v){return v!=null?v.toFixed(3):"";}} /><Tooltip content={<CTip/>}/><ReferenceLine y={0} stroke={BDL}/><Bar dataKey="hist" name="Hist" opacity={0.6} radius={[1,1,0,0]}>{visSubData.map(function(e,i){return <Cell key={i} fill={(e.hist||0)>=0?G:R}/>;})}</Bar><Line type="monotone" dataKey="macd" stroke={G} strokeWidth={1.5} dot={false} name="MACD"/><Line type="monotone" dataKey="sig" stroke={R} strokeWidth={1.5} dot={false} name="Signal"/></ComposedChart></ResponsiveContainer>)}
                </div>
                {/* Volume */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:10}}>
                  <div style={{marginBottom:8}}><span style={{fontSize:8.5,color:MT}}>VOLUME</span></div>
                  {!loadChart&&visSubData.length>0&&(<ResponsiveContainer width="100%" height={isMobile?55:65}><BarChart data={visSubData} margin={{top:0,right:4,bottom:0,left:0}}><YAxis tick={{fill:MT,fontSize:7}} width={28} tickFormatter={function(v){return v!=null?v.toFixed(1):"";}} /><Tooltip content={<CTip/>}/><Bar dataKey="vol" name="Vol" radius={[1,1,0,0]}>{visSubData.map(function(e,i){return <Cell key={i} fill={(e.vol||0)>1.5?B:B+"55"}/>;})}</Bar></BarChart></ResponsiveContainer>)}
                </div>
              </div>
              {/* Right panel */}
              <div style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                    <span style={{fontSize:8.5,color:MT}}>INDICATORS [{tf.label}]</span>
                    {ta.valid&&<div style={{display:"flex",gap:5}}><Tag label={ta.bull+" BULL"} color={G}/><Tag label={ta.bear+" BEAR"} color={R}/></div>}
                  </div>
                  {ta.valid&&(
                    <div>
                      <div style={{marginBottom:10}}>
                        <div style={{display:"flex",height:5,borderRadius:3,overflow:"hidden"}}><div style={{flex:ta.bull,background:G}}/><div style={{flex:ta.bear,background:R}}/></div>
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:7.5,marginTop:3}}><span style={{color:G}}>{((ta.bull/(ta.bull+ta.bear))*100).toFixed(0)}% BULL</span><span style={{color:R}}>{((ta.bear/(ta.bull+ta.bear))*100).toFixed(0)}% BEAR</span></div>
                      </div>
                      {[
                        {l:"RSI (14)",v:ta.rsi!=null?ta.rsi.toFixed(2):"--",tag:(ta.rsi||50)>70?"OB":(ta.rsi||50)<30?"OS":"NEUT",tc:(ta.rsi||50)>70?R:(ta.rsi||50)<30?G:MT},
                        {l:"Williams %R",v:ta.wr!=null?ta.wr.toFixed(1):"--",tag:(ta.wr||-50)<-80?"OS":(ta.wr||-50)>-20?"OB":"NEUT",tc:(ta.wr||-50)<-80?G:(ta.wr||-50)>-20?R:MT},
                        {l:"MACD Hist",v:ta.macdH!=null?ta.macdH.toFixed(5):"--",tag:(ta.macdH||0)>0?"BULL":"BEAR",tc:(ta.macdH||0)>0?G:R},
                        {l:"EMA Cross",v:(ta.e20||0)>(ta.e50||0)?"GOLDEN":"DEATH",tag:(ta.e20||0)>(ta.e50||0)?"^":"v",tc:(ta.e20||0)>(ta.e50||0)?G:R},
                        {l:"EMA 200",v:fpr(ta.e200),tag:ta.e200!=null?(ta.price||0)>(ta.e200||0)?"ABOVE":"BELOW":"--",tc:ta.e200!=null?(ta.price||0)>(ta.e200||0)?G:R:MT},
                        {l:"SAR",v:fpr(ta.sar),tag:ta.sarBull?"BULL":"BEAR",tc:ta.sarBull?G:R},
                        {l:"VWAP",v:fpr(ta.vwap),tag:(ta.price||0)>(ta.vwap||0)?"ABOVE":"BELOW",tc:(ta.price||0)>(ta.vwap||0)?G:R},
                        {l:"BB Width",v:ta.bbW!=null?ta.bbW.toFixed(2)+"%":"--",tag:(ta.bbW||5)<3?"SQUEEZE":"OK",tc:(ta.bbW||5)<3?AM:MT},
                        {l:"Support",v:fpr(ta.support),vc:G},{l:"Resistance",v:fpr(ta.resistance),vc:R},
                        {l:"Trend",v:ta.trend||"--",vc:(ta.trend||"").includes("BULL")?G:(ta.trend||"").includes("BEAR")?R:AM},
                      ].map(function(d,i){return <IRow key={i} label={d.l} value={d.v||"--"} tag={d.tag} tc={d.tc} vc={d.vc}/>;}) }
                    </div>
                  )}
                  {loadChart&&[0,1,2,3,4,5,6,7].map(function(i){return <div key={i} style={{padding:"6px 0",borderBottom:"1px solid "+BD}}><Skel/></div>;})}
                </div>
                {ta.valid&&taShort.valid&&(
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                    <div style={{fontSize:8.5,color:MT,marginBottom:10}}>MULTI-TIMEFRAME</div>
                    {[{tf:"Short",ta:taShort},{tf:tf.label+" Current",ta:ta}].map(function(item,i){
                      var pct=(item.ta.bull/(item.ta.bull+item.ta.bear))*100;
                      return(<div key={i} style={{marginBottom:10}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:9,color:MT}}>{item.tf}</span><span style={{fontSize:9,color:item.ta.bull>item.ta.bear?G:R,fontWeight:700}}>{item.ta.bull>item.ta.bear?"BULL":"BEAR"} ({pct.toFixed(0)}%)</span></div><PBar v={pct} c={item.ta.bull>item.ta.bear?G:R} h={5}/></div>);
                    })}
                    <div style={{padding:"6px 10px",borderRadius:5,background:S3,fontSize:8.5}}><span style={{color:MT}}>MTF: </span><span style={{fontWeight:700,color:(taShort.bull>taShort.bear)===(ta.bull>ta.bear)?G:AM}}>{(taShort.bull>taShort.bear)===(ta.bull>ta.bear)?"ALIGNED":"DIVERGING"}</span></div>
                  </div>
                )}
                {ta.fib&&ta.fib.r618&&(
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                    <div style={{fontSize:8.5,color:MT,marginBottom:10}}>FIBONACCI</div>
                    {[{l:"100%",v:ta.fib.r100,c:R},{l:"61.8%",v:ta.fib.r618,c:G},{l:"50.0%",v:ta.fib.r500,c:CY},{l:"38.2%",v:ta.fib.r382,c:B},{l:"0%",v:ta.fib.r0,c:R}].map(function(x,i){return <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid "+BD}}><span style={{fontSize:9,color:MT}}>{x.l}</span><span style={{fontSize:9.5,fontWeight:600,color:x.c}}>{fpr(x.v)}</span></div>;})}
                  </div>
                )}
                {!analysis&&!aiLoad&&!aiErr&&ta.valid&&<div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:22,textAlign:"center"}}><div style={{fontSize:26,marginBottom:10,color:G}}>!</div><div style={{color:MT,fontSize:10.5,lineHeight:2}}>{ta.bull+ta.bear} indicators on {tf.label}<br/><span style={{color:G,fontWeight:700}}>Tap DEEP ANALYSIS</span></div></div>}
                {aiLoad&&<div style={{background:S2,border:"1px solid "+G+"30",borderRadius:7,padding:26,textAlign:"center"}}><Spin size={28}/><div style={{color:MT,fontSize:9.5,marginTop:12}}>ANALYZING {tf.label}</div></div>}
                {aiErr&&!aiLoad&&<div style={{background:R+"0d",border:"1px solid "+R+"40",borderRadius:7,padding:16,textAlign:"center"}}><div style={{color:R,marginBottom:12}}>{aiErr}</div><button onClick={doAnalysis} className="btn">Retry</button></div>}
                {analysis&&!aiLoad&&(
                  <div className="fu" style={{display:"flex",flexDirection:"column",gap:11}}>
                    {analysis._partial&&<div style={{background:AM+"10",border:"1px solid "+AM+"40",borderRadius:6,padding:"8px 12px",fontSize:9.5,color:AM}}>Partial result - retry for full analysis</div>}
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:16,textAlign:"center"}}>
                      <div style={{fontSize:32,color:sc(analysis.signal),fontWeight:900,letterSpacing:4,textShadow:"0 0 30px "+sc(analysis.signal)+"60"}}>{analysis.signal}</div>
                      <div style={{display:"flex",justifyContent:"center",gap:7,marginTop:10,flexWrap:"wrap"}}>
                        <Tag label={analysis.confidence+"% CONF"} color={sc(analysis.signal)}/>
                        {analysis.signalQuality&&<Tag label={"GRADE "+analysis.signalQuality} color={qc(analysis.signalQuality)}/>}
                        {analysis.marketPhase&&<Tag label={analysis.marketPhase} color={B}/>}
                        <Tag label={tf.label} color={MT}/>
                      </div>
                      <div style={{marginTop:10}}><PBar v={analysis.confidence} c={sc(analysis.signal)} h={5}/></div>
                      {confHist.length>=2&&<div style={{marginTop:8,fontSize:8.5,color:MT}}>Trend: {confHist.map(function(v,i){return <span key={i} style={{color:sc(analysis.signal),marginRight:3}}>{v}%</span>;})}</div>}
                      {prevAnalysis&&<div style={{marginTop:7,padding:"5px 10px",background:S3,borderRadius:5,fontSize:8.5,color:MT}}>Prev: <span style={{color:sc(prevAnalysis.signal)}}>{prevAnalysis.signal} {prevAnalysis.confidence}%</span>  <span style={{color:analysis.confidence>prevAnalysis.confidence?G:R}}>{analysis.confidence>prevAnalysis.confidence?"Conf +":"Conf -"}{Math.abs(analysis.confidence-prevAnalysis.confidence)}%</span></div>}
                    </div>
                    {analysis.scenarios&&(
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                        <div style={{fontSize:8.5,color:MT,marginBottom:11}}>3-SCENARIO FORECAST</div>
                        {[{k:"bearish",l:"BEAR",c:R},{k:"base",l:"BASE",c:AM},{k:"bullish",l:"BULL",c:G}].map(function(item){
                          var s=analysis.scenarios[item.k];if(!s)return null;
                          return <div key={item.k} style={{marginBottom:10,padding:"9px 11px",background:S3,borderRadius:6,borderLeft:"3px solid "+item.c}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{color:item.c,fontSize:9,fontWeight:800}}>{item.l} CASE</span><div style={{display:"flex",gap:8}}><span style={{fontSize:9,color:MT}}>{s.probability}%</span><span style={{fontSize:10.5,fontWeight:700,color:item.c}}>{fpr(s.price)}</span></div></div><PBar v={s.probability} c={item.c} h={3}/>{s.trigger&&<div style={{fontSize:8.5,color:MT,marginTop:5}}>{s.trigger}</div>}</div>;
                        })}
                      </div>
                    )}
                    {(analysis.entryZone||analysis.stopLoss)&&(
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                        <div style={{fontSize:8.5,color:MT,marginBottom:10}}>TRADE SETUP</div>
                        {analysis.entryZone&&<IRow label="Entry Zone" value={fpr(analysis.entryZone.low)+" - "+fpr(analysis.entryZone.high)} vc={B}/>}
                        {analysis.stopLoss&&<IRow label="Stop Loss" value={fpr(analysis.stopLoss)} vc={R}/>}
                        {analysis.takeProfit1&&<IRow label="TP 1" value={fpr(analysis.takeProfit1)} vc={G}/>}
                        {analysis.takeProfit2&&<IRow label="TP 2" value={fpr(analysis.takeProfit2)} vc={G}/>}
                        {analysis.riskReward&&<IRow label="R/R" value={"1 : "+Number(analysis.riskReward).toFixed(2)} vc={analysis.riskReward>=2?G:AM}/>}
                        {analysis.tradeSetup&&<div style={{marginTop:10,padding:"8px 10px",background:S3,borderRadius:4,fontSize:10,color:MT,lineHeight:1.65,borderLeft:"2px solid "+G+"50"}}>{analysis.tradeSetup}</div>}
                      </div>
                    )}
                    {analysis.scorecard&&(
                      <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                        <div style={{fontSize:8.5,color:MT,marginBottom:11}}>AI SCORECARD</div>
                        {Object.keys(analysis.scorecard).map(function(k){var v=analysis.scorecard[k];return <div key={k} style={{marginBottom:8}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:8.5,color:MT,textTransform:"uppercase"}}>{k}</span><span style={{fontSize:10,fontWeight:700,color:v>=60?G:v<=40?R:AM}}>{v}/100</span></div><PBar v={v} c={v>=60?G:v<=40?R:AM} h={4}/></div>;})}
                      </div>
                    )}
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
                      <div style={{fontSize:8.5,color:MT,marginBottom:10}}>ANALYSIS</div>
                      {analysis.summary&&<p style={{color:TX,fontSize:11,lineHeight:1.9,marginBottom:12}}>{analysis.summary}</p>}
                      {analysis.shortTermBias&&<div><div style={{fontSize:8.5,color:CY,marginBottom:7}}>SHORT-TERM</div><p style={{color:MT,fontSize:10.5,lineHeight:1.75,marginBottom:11}}>{analysis.shortTermBias}</p></div>}
                      {analysis.keyFactors&&analysis.keyFactors.length>0&&<div><div style={{fontSize:8.5,color:MT,marginBottom:8}}>KEY FACTORS</div>{analysis.keyFactors.map(function(f,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:6}}><span style={{color:G,fontSize:8,marginTop:3}}>*</span><span style={{color:TX,fontSize:10.5,lineHeight:1.65}}>{f}</span></div>;})}</div>}
                      {analysis.risks&&analysis.risks.length>0&&<div style={{marginTop:12}}><div style={{fontSize:8.5,color:R,marginBottom:8}}>RISKS</div>{analysis.risks.map(function(r,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:6}}><span style={{color:R,fontSize:8,marginTop:3}}>!</span><span style={{color:TX,fontSize:10.5,lineHeight:1.65}}>{r}</span></div>;})}</div>}
                      {analysis.patterns&&analysis.patterns.length>0&&<div style={{marginTop:11,display:"flex",gap:5,flexWrap:"wrap"}}>{analysis.patterns.map(function(p,i){return <Tag key={i} label={p} color={B}/>;})}</div>}
                    </div>
                    <div style={{fontSize:8,color:DM,textAlign:"center"}}>Educational only. Not financial advice.</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ====== NEWS ====== */}
      {tab==="news"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1000,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>CRYPTO NEWS</div><div style={{color:MT,fontSize:9,marginTop:1}}>Sentiment-tagged live feed</div></div>
            <div style={{marginLeft:"auto",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              <select value={newsCoin.id} onChange={function(e){var nc=COINS.find(function(c){return c.id===e.target.value;})||COINS[0];setNewsCoin(nc);}} style={{height:32,minWidth:140}}>
                {COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}
              </select>
              {["all","positive","negative","neutral"].map(function(f){var col=f==="positive"?G:f==="negative"?R:f==="neutral"?AM:MT;var lbl=f==="all"?"ALL":f==="positive"?"BULL":f==="negative"?"BEAR":"NEUT";return <button key={f} onClick={function(){setNewsFilter(f);}} style={{height:32,padding:"0 12px",border:"1px solid "+(newsFilter===f?col:BD),background:newsFilter===f?col+"18":"transparent",color:newsFilter===f?col:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9.5,fontWeight:700}}>{lbl}</button>;})}
              <button onClick={function(){loadNews(newsCoin);}} className="btn">{newsLoad?"...":"Refresh"}</button>
            </div>
          </div>
          {news.length>0&&(
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:14}}>
              {["positive","negative","neutral"].map(function(s){var cnt=news.filter(function(n){return n.sentiment===s;}).length,col=s==="positive"?G:s==="negative"?R:AM,lbl=s==="positive"?"BULLISH":s==="negative"?"BEARISH":"NEUTRAL";return <div key={s} style={{background:S2,border:"1px solid "+col+"40",borderRadius:7,padding:"10px 12px"}}><div style={{color:col,fontSize:8,letterSpacing:2,marginBottom:3}}>{lbl}</div><div style={{color:col,fontSize:20,fontWeight:800}}>{cnt}</div></div>;})}
            </div>
          )}
          {newsLoad&&<div style={{textAlign:"center",padding:40}}><Spin size={28}/><div style={{color:MT,marginTop:12}}>Loading news...</div></div>}
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {filteredNews.map(function(n){
              var col=n.sentiment==="positive"?G:n.sentiment==="negative"?R:AM;
              var dt=new Date(n.published_at),ago=Math.floor((Date.now()-dt.getTime())/3600000);
              var timeStr=ago<1?"Just now":ago<24?ago+"h ago":Math.floor(ago/24)+"d ago";
              var bull=(n.votes||{}).positive||0,bear=(n.votes||{}).negative||0;
              return(
                <div key={n.id} style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:13,borderLeft:"3px solid "+col}}>
                  <div style={{display:"flex",gap:8,marginBottom:7,flexWrap:"wrap"}}>
                    <Tag label={n.sentiment==="positive"?"BULLISH":n.sentiment==="negative"?"BEARISH":"NEUTRAL"} color={col}/>
                    {(n.currencies||[]).slice(0,3).map(function(sym,i){return <Tag key={i} label={sym} color={MT}/>;}) }
                  </div>
                  <div style={{color:TX,fontSize:11.5,lineHeight:1.65,marginBottom:7}}>{n.title}</div>
                  <div style={{display:"flex",gap:14,flexWrap:"wrap"}}><span style={{color:MT,fontSize:9}}>{n.source}</span><span style={{color:MT,fontSize:9}}>{timeStr}</span>{bull+bear>0&&<div style={{display:"flex",gap:7}}><span style={{color:G,fontSize:9}}>{bull} bull</span><span style={{color:R,fontSize:9}}>{bear} bear</span></div>}</div>
                  {bull+bear>0&&<div style={{marginTop:8,display:"flex",height:3,borderRadius:2,overflow:"hidden",gap:1}}><div style={{flex:bull,background:G}}/><div style={{flex:bear,background:R}}/></div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====== BACKTEST ====== */}
      {tab==="backtest"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1200,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>STRATEGY BACKTESTER</div><div style={{color:MT,fontSize:9,marginTop:1}}>90-day simulation on Binance daily candles</div></div>
            <div style={{marginLeft:"auto",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              <select value={btCoin.id} onChange={function(e){setBtCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{height:34,minWidth:160}}>
                {COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}
              </select>
              <select value={btStrat} onChange={function(e){setBtStrat(e.target.value);}} style={{height:34,minWidth:140}}>
                <option value="COMBINED">Combined (All)</option>
                <option value="RSI">RSI Only</option>
                <option value="EMA">EMA Cross</option>
                <option value="MACD">MACD Cross</option>
              </select>
              <button onClick={runBT} disabled={btLoading} className="btn" style={{height:34,padding:"0 18px"}}>{btLoading?"Running...":"Run Backtest"}</button>
            </div>
          </div>
          {btLoading&&<div style={{textAlign:"center",padding:60}}><Spin size={30}/><div style={{color:MT,marginTop:14,fontSize:11}}>Running {btStrat} on {btCoin.sym}...</div></div>}
          {btResult&&!btLoading&&(
            <div className="fu">
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:9,marginBottom:16}}>
                {[
                  {l:"TOTAL RETURN",v:(btResult.totalReturn>=0?"+":"")+btResult.totalReturn.toFixed(2)+"%",c:pc(btResult.totalReturn)},
                  {l:"BUY AND HOLD",v:(btResult.bhReturn>=0?"+":"")+btResult.bhReturn.toFixed(2)+"%",c:pc(btResult.bhReturn)},
                  {l:"ALPHA",v:(btResult.totalReturn-btResult.bhReturn>=0?"+":"")+(btResult.totalReturn-btResult.bhReturn).toFixed(2)+"%",c:pc(btResult.totalReturn-btResult.bhReturn)},
                  {l:"WIN RATE",v:btResult.winRate.toFixed(1)+"%",c:btResult.winRate>50?G:R},
                  {l:"TOTAL TRADES",v:btResult.numTrades},
                  {l:"MAX DRAWDOWN",v:"-"+btResult.maxDrawdown.toFixed(2)+"%",c:R},
                  {l:"FINAL VALUE",v:"$"+fd(btResult.finalValue),c:pc(btResult.totalReturn)},
                  {l:"AVG WIN",v:btResult.avgWin!=null?"+"+btResult.avgWin.toFixed(2)+"%":"--",c:G},
                  {l:"AVG LOSS",v:btResult.avgLoss!=null?btResult.avgLoss.toFixed(2)+"%":"--",c:R},
                  {l:"SHARPE RATIO",v:btResult.sharpe!=null?btResult.sharpe.toFixed(2):"--",c:btResult.sharpe>1?G:btResult.sharpe>0?AM:R,tip:">1 good, >2 excellent"},
                  {l:"SORTINO RATIO",v:btResult.sortino!=null?btResult.sortino.toFixed(2):"--",c:btResult.sortino>1?G:btResult.sortino>0?AM:R,tip:"Penalises downside only"},
                  {l:"PROFIT FACTOR",v:btResult.profitFactor!=null?btResult.profitFactor.toFixed(2):"--",c:btResult.profitFactor>1.5?G:btResult.profitFactor>1?AM:R,tip:"Gross win / gross loss. >1.5 solid"},
                ].map(function(s,i){
                  return(
                    <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"11px 12px"}}>
                      <div style={{color:MT,fontSize:8,letterSpacing:1.5,marginBottom:5}}>{s.l}</div>
                      <div style={{color:s.c||TX,fontSize:16,fontWeight:800}}>{s.v}</div>
                      {s.tip&&<div style={{color:MT,fontSize:7.5,marginTop:4}}>{s.tip}</div>}
                    </div>
                  );
                })}
              </div>
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16,marginBottom:14}}>
                <div style={{fontSize:8.5,color:MT,marginBottom:12}}>EQUITY CURVE</div>
                <ResponsiveContainer width="100%" height={isMobile?160:220}>
                  <ComposedChart data={btResult.equity} margin={{top:4,right:4,bottom:0,left:0}}>
                    <CartesianGrid strokeDasharray="3 3" stroke={BD}/>
                    <XAxis dataKey="d" tick={{fill:MT,fontSize:7}} tickLine={false} interval={Math.floor(btResult.equity.length/7)}/>
                    <YAxis yAxisId="eq" tick={{fill:MT,fontSize:7}} tickLine={false} axisLine={false} width={60} tickFormatter={function(v){return "$"+fd(v,0);}}/>
                    <YAxis yAxisId="px" orientation="right" tick={{fill:MT,fontSize:7}} tickLine={false} axisLine={false} width={60} tickFormatter={function(v){return "$"+fd(v,0);}}/>
                    <Tooltip content={<CTip/>}/>
                    <Line yAxisId="eq" type="monotone" dataKey="value" stroke={G} strokeWidth={2} dot={false} name="Strategy"/>
                    <Line yAxisId="px" type="monotone" dataKey="price" stroke={MT} strokeWidth={1} dot={false} strokeDasharray="4 2" name="Price"/>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              {btResult.trades.length>0&&(
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,overflowX:"auto"}}>
                  <div style={{fontSize:8.5,color:MT,marginBottom:12}}>TRADE LOG ({btResult.trades.length} trades)</div>
                  <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?460:"auto"}}>
                    <thead><tr>{["DATE","ENTRY","EXIT","P&L","ROI","RESULT"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                    <tbody>
                      {btResult.trades.slice(-20).map(function(t,i){return <tr key={i} className="hr"><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{t.date}</td><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,fontSize:10}}>{fpr(t.entry)}</td><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,fontSize:10}}>{fpr(t.exit)}</td><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:pc(t.pnl),fontWeight:700,fontSize:10}}>{(t.pnl>=0?"+":"")+"$"+fd(t.pnl)}</td><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:pc(t.pct),fontWeight:700,fontSize:10}}>{fp(t.pct)}</td><td style={{padding:"8px 10px",borderBottom:"1px solid "+BD}}><Tag label={t.win?"WIN":"LOSS"} color={t.win?G:R}/></td></tr>;})}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ====== TIER 2: AI TRADING JOURNAL ====== */}
      {tab==="journal"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1100,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>AI TRADING JOURNAL</div><div style={{color:MT,fontSize:9.5,marginTop:2}}>Log trades. AI reviews entry quality, risk management, and lessons learned.</div></div>
            <Tag label={journal.length+" entries"} color={CY}/>
          </div>

          <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16,marginBottom:20}}>
            {/* LOG FORM */}
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
              <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>LOG NEW TRADE</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>COIN</div>
                    <select value={jForm.coin} onChange={function(e){setJForm(function(p){return Object.assign({},p,{coin:e.target.value});});}} style={{height:32,width:"100%"}}>
                      {COINS.map(function(c){return <option key={c.id} value={c.sym}>{c.sym}</option>;})}
                    </select>
                  </div>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>DIRECTION</div>
                    <select value={jForm.direction} onChange={function(e){setJForm(function(p){return Object.assign({},p,{direction:e.target.value});});}} style={{height:32,width:"100%"}}>
                      <option value="LONG">LONG (Buy)</option>
                      <option value="SHORT">SHORT (Sell)</option>
                    </select>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>ENTRY PRICE ($)</div><input type="number" placeholder="e.g. 84200" value={jForm.entry} onChange={function(e){setJForm(function(p){return Object.assign({},p,{entry:e.target.value});});}} style={{height:32,width:"100%"}}/></div>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>EXIT PRICE ($)</div><input type="number" placeholder="e.g. 87000" value={jForm.exit} onChange={function(e){setJForm(function(p){return Object.assign({},p,{exit:e.target.value});});}} style={{height:32,width:"100%"}}/></div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>POSITION SIZE</div><input type="text" placeholder="e.g. 0.5 BTC or 5%" value={jForm.size} onChange={function(e){setJForm(function(p){return Object.assign({},p,{size:e.target.value});});}} style={{height:32,width:"100%"}}/></div>
                  <div><div style={{fontSize:8,color:MT,marginBottom:5}}>DATE</div><input type="text" placeholder="e.g. 2026-03-22" value={jForm.date} onChange={function(e){setJForm(function(p){return Object.assign({},p,{date:e.target.value});});}} style={{height:32,width:"100%"}}/></div>
                </div>
                {jForm.entry&&jForm.exit&&(
                  <div style={{padding:"8px 12px",background:S3,borderRadius:6,fontSize:10}}>
                    Calculated P&L: <span style={{color:pc(((parseFloat(jForm.exit)-parseFloat(jForm.entry))/parseFloat(jForm.entry))*(jForm.direction==="LONG"?1:-1)),fontWeight:700}}>{(((parseFloat(jForm.exit)-parseFloat(jForm.entry))/parseFloat(jForm.entry))*100*(jForm.direction==="LONG"?1:-1)).toFixed(3)}%{((parseFloat(jForm.exit)-parseFloat(jForm.entry))/parseFloat(jForm.entry))*(jForm.direction==="LONG"?1:-1)>0?" WIN":" LOSS"}</span>
                  </div>
                )}
                <div>
                  <div style={{fontSize:8,color:MT,marginBottom:5}}>TRADE NOTES (why you entered, your reasoning, what happened)</div>
                  <textarea rows={4} placeholder="e.g. RSI oversold, EMA golden cross, expected bounce from support..." value={jForm.notes} onChange={function(e){setJForm(function(p){return Object.assign({},p,{notes:e.target.value});});}} style={{width:"100%",height:88,lineHeight:1.6}}/>
                </div>
                <button onClick={saveJournalEntry} disabled={!jForm.coin||!jForm.entry||!jForm.exit} style={{background:CY+"12",border:"1px solid "+CY,color:CY,padding:"10px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:800,opacity:(!jForm.coin||!jForm.entry||!jForm.exit)?0.5:1}}>
                  + LOG TRADE
                </button>
              </div>
            </div>

            {/* AI REVIEW PANEL */}
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
              <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>AI TRADE REVIEW</div>
              {jSelected===null&&<div style={{textAlign:"center",padding:30,color:MT,fontSize:11}}>Select a journal entry from the list below to get AI feedback.</div>}
              {jSelected!==null&&!jAiLoad&&!jAiResult&&!jAiErr&&(
                <div style={{textAlign:"center",padding:20}}>
                  <div style={{color:TX,marginBottom:14,fontSize:11}}>Entry selected: <strong style={{color:CY}}>{journal[jSelected]&&journal[jSelected].coin} {journal[jSelected]&&journal[jSelected].direction}</strong></div>
                  <button onClick={function(){reviewTrade(journal[jSelected]);}} style={{background:CY+"12",border:"1px solid "+CY,color:CY,padding:"10px 28px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:800}}>Get AI Review</button>
                </div>
              )}
              {jAiLoad&&<div style={{textAlign:"center",padding:28}}><Spin size={28}/><div style={{color:MT,marginTop:12,fontSize:10}}>AI reviewing your trade...</div></div>}
              {jAiErr&&!jAiLoad&&<div style={{background:R+"0d",border:"1px solid "+R+"40",borderRadius:7,padding:14,color:R,marginBottom:12}}>{jAiErr}</div>}
              {jAiResult&&!jAiLoad&&(
                <div className="fu">
                  {/* Verdict header */}
                  <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14,flexWrap:"wrap"}}>
                    <div style={{fontSize:22,fontWeight:900,color:jAiResult.verdict==="WIN"?G:jAiResult.verdict==="LOSS"?R:AM}}>{jAiResult.verdict}</div>
                    <Tag label={"GRADE "+jAiResult.overallGrade} color={qc(jAiResult.overallGrade)}/>
                    <Tag label={jAiResult.actualPnlPct!=null?(jAiResult.actualPnlPct>=0?"+":"")+jAiResult.actualPnlPct.toFixed(2)+"%":"--"} color={pc(jAiResult.actualPnlPct)}/>
                    <Tag label={jAiResult.wouldRetake?"WOULD RETAKE":"AVOID RETAKE"} color={jAiResult.wouldRetake?G:R}/>
                  </div>
                  {/* Score cards */}
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:14}}>
                    {[{l:"RISK MGMT",v:jAiResult.riskManagement},{l:"ENTRY",v:jAiResult.entryQuality},{l:"EXIT",v:jAiResult.exitQuality}].map(function(s,i){
                      var col=s.v==="EXCELLENT"?G:s.v==="GOOD"?LM:s.v==="OK"?AM:R;
                      return <div key={i} style={{background:S3,borderRadius:6,padding:"8px 10px"}}><div style={{fontSize:7.5,color:MT,marginBottom:4}}>{s.l}</div><div style={{color:col,fontSize:10,fontWeight:800}}>{s.v||"--"}</div></div>;
                    })}
                  </div>
                  {/* Detailed feedback */}
                  {jAiResult.detailedFeedback&&<p style={{color:TX,fontSize:11,lineHeight:1.85,marginBottom:12}}>{jAiResult.detailedFeedback}</p>}
                  {/* Strengths */}
                  {jAiResult.strengths&&jAiResult.strengths.length>0&&(
                    <div style={{marginBottom:10}}>
                      <div style={{fontSize:8,color:G,marginBottom:6,letterSpacing:1}}>STRENGTHS</div>
                      {jAiResult.strengths.map(function(s,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:5}}><span style={{color:G,fontSize:8,marginTop:2}}>+</span><span style={{color:TX,fontSize:10.5}}>{s}</span></div>;})}
                    </div>
                  )}
                  {/* Improvements */}
                  {jAiResult.improvements&&jAiResult.improvements.length>0&&(
                    <div style={{marginBottom:10}}>
                      <div style={{fontSize:8,color:AM,marginBottom:6,letterSpacing:1}}>IMPROVEMENTS</div>
                      {jAiResult.improvements.map(function(s,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:5}}><span style={{color:AM,fontSize:8,marginTop:2}}>!</span><span style={{color:TX,fontSize:10.5}}>{s}</span></div>;})}
                    </div>
                  )}
                  {/* Key lesson */}
                  {jAiResult.lesson&&(
                    <div style={{padding:"10px 12px",background:CY+"0d",border:"1px solid "+CY+"30",borderRadius:6,marginTop:8}}>
                      <div style={{fontSize:8,color:CY,marginBottom:5,letterSpacing:1}}>KEY LESSON</div>
                      <div style={{color:TX,fontSize:11}}>{jAiResult.lesson}</div>
                    </div>
                  )}
                  {jAiResult.wouldRetakeReason&&<div style={{marginTop:10,fontSize:9.5,color:MT}}>Would retake: {jAiResult.wouldRetakeReason}</div>}
                </div>
              )}
            </div>
          </div>

          {/* JOURNAL HISTORY */}
          {journal.length>0&&(
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
              <div style={{fontSize:8.5,color:MT,letterSpacing:1.5,marginBottom:12}}>JOURNAL HISTORY</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {journal.map(function(entry,i){
                  var pnlPct=entry.entry&&entry.exit?(((parseFloat(entry.exit)-parseFloat(entry.entry))/parseFloat(entry.entry))*100*(entry.direction==="LONG"?1:-1)):null;
                  var isSelected=jSelected===i;
                  return(
                    <div key={entry.id} onClick={function(){setJSelected(i);setJAiResult(entry.aiReview||null);setJAiErr(null);}} style={{background:isSelected?CY+"0d":S3,border:"1px solid "+(isSelected?CY:BD),borderRadius:6,padding:"11px 14px",cursor:"pointer"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                        <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                          <span style={{fontWeight:800,fontSize:12}}>{entry.coin}</span>
                          <Tag label={entry.direction} color={entry.direction==="LONG"?G:R}/>
                          {pnlPct!=null&&<Tag label={(pnlPct>=0?"+":"")+pnlPct.toFixed(2)+"% "+(pnlPct>=0?"WIN":"LOSS")} color={pc(pnlPct)}/>}
                          {entry.aiReview&&<Tag label={"Reviewed: "+entry.aiReview.overallGrade} color={qc(entry.aiReview.overallGrade)}/>}
                        </div>
                        <div style={{display:"flex",gap:8,alignItems:"center"}}>
                          <span style={{color:MT,fontSize:9}}>{entry.date||new Date(entry.ts).toLocaleDateString()}</span>
                          <button onClick={function(e){e.stopPropagation();var updated=journal.filter(function(_,j){return j!==i;});setJournal(updated);try{localStorage.setItem("sx_journal",JSON.stringify(updated));}catch(_){}if(jSelected===i){setJSelected(null);setJAiResult(null);}}} style={{background:"transparent",border:"none",color:MT,cursor:"pointer",fontSize:13}}>x</button>
                        </div>
                      </div>
                      {entry.notes&&<div style={{color:MT,fontSize:9.5,marginTop:6,lineHeight:1.5}}>{entry.notes.slice(0,100)}{entry.notes.length>100?"...":""}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {journal.length===0&&<div style={{textAlign:"center",padding:40,color:MT,fontSize:12}}>No journal entries yet. Log your first trade above.</div>}
        </div>
      )}

      {/* ====== PORTFOLIO ====== */}
      {tab==="portfolio"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1000,margin:"0 auto"}} className="fu">
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"2fr 160px",gap:12,marginBottom:14}}>
            <div className="g1" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
              {[{l:"VALUE",v:"$"+fd(totVal)},{l:"INVESTED",v:"$"+fd(totCost)},{l:"P&L",v:(totPnl>=0?"+":"")+"$"+fd(totPnl),sub:fp((totPnl/totCost)*100),sc:pc(totPnl)}].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}><div style={{color:MT,fontSize:8,letterSpacing:2,marginBottom:5}}>{s.l}</div><div style={{color:s.sc||TX,fontSize:20,fontWeight:800}}>{s.v}</div>{s.sub&&<div style={{color:s.sc,fontSize:10,marginTop:2}}>{s.sub}</div>}</div>;})}
            </div>
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:13,display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
              <div style={{fontSize:8,color:MT,letterSpacing:2}}>ALLOCATION</div>
              <PieChart size={100} slices={portLive.filter(function(p){return p.val>0;}).map(function(p){var cfg=COINS.find(function(c){return c.id===p.id;});return{label:p.sym,value:p.val,color:cfg?cfg.col:MT};})}/>
              <div style={{display:"flex",flexDirection:"column",gap:3,width:"100%"}}>
                {portLive.filter(function(p){return p.val>0;}).map(function(p,i){var cfg=COINS.find(function(c){return c.id===p.id;});return <div key={i} style={{display:"flex",alignItems:"center",gap:5,fontSize:8.5}}><div style={{width:7,height:7,borderRadius:"50%",background:cfg?cfg.col:MT,flexShrink:0}}/><span style={{color:MT,flex:1}}>{p.sym}</span><span style={{color:TX}}>{totVal>0?((p.val/totVal)*100).toFixed(0)+"%":"--"}</span></div>;})}
              </div>
            </div>
          </div>
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13,marginBottom:13,overflowX:"auto"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><span style={{fontSize:8.5,color:MT}}>HOLDINGS</span><button onClick={function(){exportCSV(portLive);}} className="btn">Export CSV</button></div>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?520:"auto"}}>
              <thead><tr>{["ASSET","QTY","ENTRY","LIVE","VALUE","P&L","ROI",""].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"5px 8px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
              <tbody>{portLive.map(function(p,i){return <tr key={i} className="hr"><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,fontWeight:800,fontSize:11}}>{p.sym}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:MT,fontSize:10}}>{p.amount}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:MT,fontSize:10}}>{fpr(p.buyPrice)}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,fontWeight:600,fontSize:10}}>{fpr(p.lp)}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:10}}>{"$"+fd(p.val)}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:pc(p.pnl),fontWeight:700,fontSize:10}}>{(p.pnl>=0?"+":"")+"$"+fd(p.pnl)}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD,color:pc(p.pnlPct),fontWeight:700,fontSize:10}}>{fp(p.pnlPct)}</td><td style={{padding:"10px 8px",borderBottom:"1px solid "+BD}}><button onClick={function(){setPortfolio(function(pr){return pr.filter(function(_,j){return j!==i;});});}} style={{background:"transparent",border:"none",color:MT,cursor:"pointer",fontSize:13}}>x</button></td></tr>;})}
              </tbody>
            </table>
          </div>
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13,marginBottom:13}}>
            <div style={{fontSize:8.5,color:MT,marginBottom:12}}>ADD POSITION</div>
            <div className="cm" style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>COIN</div><select value={newPos.coinId} onChange={function(e){setNewPos(function(p){return Object.assign({},p,{coinId:e.target.value});});}} style={{height:34,minWidth:isMobile?"100%":170}}>{COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}</select></div>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>AMOUNT</div><input type="number" placeholder="0.00" value={newPos.amount} onChange={function(e){setNewPos(function(p){return Object.assign({},p,{amount:e.target.value});});}} style={{height:34,width:isMobile?"100%":110}}/></div>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>BUY PRICE ($)</div><input type="number" placeholder="0.00" value={newPos.buyPrice} onChange={function(e){setNewPos(function(p){return Object.assign({},p,{buyPrice:e.target.value});});}} style={{height:34,width:isMobile?"100%":130}}/></div>
              <button onClick={function(){if(!newPos.amount||!newPos.buyPrice)return;var c=COINS.find(function(x){return x.id===newPos.coinId;});setPortfolio(function(p){return p.concat([{id:c.id,sym:c.sym,amount:parseFloat(newPos.amount),buyPrice:parseFloat(newPos.buyPrice)}]);});setNewPos({coinId:"bitcoin",amount:"",buyPrice:""}); }} style={{height:34,padding:"0 20px",background:G+"12",border:"1px solid "+G,color:G,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontWeight:800,fontSize:10.5}}>+ ADD</button>
            </div>
          </div>
          {/* PRICE ALERTS */}
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:13}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <span style={{fontSize:8.5,color:MT}}>PRICE ALERTS</span>
              {typeof Notification!=="undefined"&&Notification.permission!=="granted"&&<button onClick={reqNotif} style={{background:B+"12",border:"1px solid "+B+"60",color:B,padding:"3px 10px",borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>Enable Notifications</button>}
            </div>
            {alerts.length>0&&<div style={{marginBottom:12}}>{alerts.map(function(al,i){return <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 10px",background:S3,borderRadius:5,marginBottom:5}}><div><span style={{fontWeight:700,fontSize:10.5}}>{al.sym}</span><span style={{color:MT,fontSize:10,marginLeft:8}}>{al.dir==="above"?"above":"below"}</span><span style={{color:al.dir==="above"?G:R,fontWeight:700,fontSize:10.5,marginLeft:6}}>{fpr(al.targetPrice)}</span></div><button onClick={function(){saveAlerts(alerts.filter(function(_,j){return j!==i;}));}} style={{background:"transparent",border:"none",color:MT,cursor:"pointer",fontSize:14}}>x</button></div>;})}</div>}
            {alerts.length===0&&<div style={{color:MT,fontSize:10,marginBottom:12}}>No active alerts.</div>}
            <div className="cm" style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>COIN</div><select value={alertForm.coinId} onChange={function(e){setAlertForm(function(p){return Object.assign({},p,{coinId:e.target.value});});}} style={{height:32,minWidth:isMobile?"100%":140}}>{COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name}</option>;})}</select></div>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>DIRECTION</div><select value={alertForm.dir} onChange={function(e){setAlertForm(function(p){return Object.assign({},p,{dir:e.target.value});});}} style={{height:32,width:100}}><option value="above">Above</option><option value="below">Below</option></select></div>
              <div style={{flex:isMobile?"1 1 100%":"none"}}><div style={{fontSize:8,color:MT,marginBottom:5}}>TARGET ($)</div><input type="number" placeholder="0.00" value={alertForm.targetPrice} onChange={function(e){setAlertForm(function(p){return Object.assign({},p,{targetPrice:e.target.value});});}} style={{height:32,width:isMobile?"100%":120}}/></div>
              <button onClick={function(){if(!alertForm.targetPrice)return;var c=COINS.find(function(x){return x.id===alertForm.coinId;});saveAlerts(alerts.concat([{coinId:c.id,sym:c.sym,targetPrice:parseFloat(alertForm.targetPrice),dir:alertForm.dir}]));setAlertForm({coinId:"bitcoin",targetPrice:"",dir:"above"});}} style={{height:32,padding:"0 16px",background:AM+"12",border:"1px solid "+AM,color:AM,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontWeight:800,fontSize:10}}>+ SET ALERT</button>
            </div>
          </div>
        </div>
      )}

      {/* ====== SIGNALS ====== */}
      {tab==="signals"&&(
        <div style={{padding:isMobile?12:18,maxWidth:900,margin:"0 auto"}} className="fu">
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:9,marginBottom:14}}>
            {[{l:"TOTAL",v:sigHist.length},{l:"RATED",v:rated.length},{l:"WIN RATE",v:acc!=null?acc+"%":"--",c:acc!=null?parseFloat(acc)>55?G:R:MT},{l:"WINS/LOSSES",v:wins.length+"/"+(rated.length-wins.length)}].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"11px 12px"}}><div style={{color:MT,fontSize:8,letterSpacing:1.5,marginBottom:5}}>{s.l}</div><div style={{color:s.c||TX,fontSize:17,fontWeight:700}}>{s.v}</div></div>;})}
          </div>
          <div style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
            <span style={{fontSize:8.5,color:MT}}>FILTER:</span>
            <div style={{display:"flex",gap:5}}>{["ALL","BUY","SELL","HOLD"].map(function(f){return <button key={f} onClick={function(){setHistFilter(f);}} style={{height:30,padding:"0 12px",border:"1px solid "+(histFilter===f?G:BD),background:histFilter===f?G+"12":"transparent",color:histFilter===f?G:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9.5,fontWeight:700}}>{f}</button>;})}</div>
            <select value={histCoin} onChange={function(e){setHistCoin(e.target.value);}} style={{height:30,minWidth:100}}><option value="ALL">All Coins</option>{COINS.map(function(c){return <option key={c.id} value={c.sym}>{c.sym}</option>;})}</select>
            <button onClick={function(){setSigHist([]);try{localStorage.removeItem("sx_h");}catch(_){} }} className="btn" style={{marginLeft:"auto"}}>CLEAR</button>
          </div>
          {filteredHist.length===0?<div style={{textAlign:"center",padding:40,color:MT}}>No signals match filter.</div>:(
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:7,overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?560:"auto"}}>
                <thead><tr>{["TIME","COIN","TF","SIGNAL","CONF","GRADE","PRICE","OUTCOME"].map(function(h){return <th key={h} style={{color:DM,fontSize:8,padding:"8px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                <tbody>
                  {filteredHist.map(function(s,i){
                    var ri=sigHist.indexOf(s);
                    return <tr key={i} className="hr"><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{new Date(s.ts).toLocaleString()}</td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,fontWeight:700}}>{s.coin}</td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{s.tf||"--"}</td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}><Tag label={s.signal} color={sc(s.signal)}/></td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:sc(s.signal),fontWeight:700,fontSize:10}}>{s.confidence}%</td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}><Tag label={s.quality||"--"} color={qc(s.quality)}/></td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,fontWeight:600,fontSize:10}}>{fpr(s.price)}</td><td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}>{s.outcome?(<span style={{color:s.outcome==="win"?G:R,fontSize:9,fontWeight:700}}>{s.outcome==="win"?"WIN":"LOSS"}</span>):(<div style={{display:"flex",gap:5}}><button onClick={function(){markOutcome(ri,"win");}} style={{background:G+"18",border:"1px solid "+G+"60",color:G,padding:"1px 7px",borderRadius:3,cursor:"pointer",fontFamily:"inherit",fontSize:8.5,fontWeight:700}}>W</button><button onClick={function(){markOutcome(ri,"loss");}} style={{background:R+"18",border:"1px solid "+R+"60",color:R,padding:"1px 7px",borderRadius:3,cursor:"pointer",fontFamily:"inherit",fontSize:8.5,fontWeight:700}}>L</button></div>)}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
          )}
          {acc!=null&&<div style={{marginTop:12,padding:"12px 14px",background:S2,border:"1px solid "+BD,borderRadius:7}}><div style={{fontSize:8.5,color:MT,marginBottom:8}}>ACCURACY TIMELINE</div><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{sigHist.filter(function(s){return s.outcome;}).map(function(s,i){return <div key={i} style={{width:14,height:14,borderRadius:3,background:s.outcome==="win"?G:R,opacity:0.85}} title={s.coin+" "+s.signal}/>;})}</div><div style={{marginTop:8,fontSize:10.5,color:TX}}>Win rate: <span style={{color:parseFloat(acc)>55?G:R,fontWeight:700}}>{acc}%</span><span style={{color:MT,fontSize:9,marginLeft:8}}>({wins.length}W / {rated.length-wins.length}L)</span></div></div>}
        </div>
      )}

      {/* ====== TIER 3: TELEGRAM BOT ====== */}
      {tab==="telegram"&&(
        <div style={{padding:isMobile?12:18,maxWidth:800,margin:"0 auto"}} className="fu">
          <div style={{marginBottom:20}}>
            <div style={{color:TX,fontSize:13,fontWeight:700,marginBottom:4}}>TELEGRAM BOT ALERTS</div>
            <div style={{color:MT,fontSize:9.5}}>Get Grade A signals sent to your Telegram instantly. Free to set up.</div>
          </div>

          {/* Setup steps */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:12,marginBottom:24}}>
            {[
              {n:"1",title:"Create a Bot",desc:"Open @BotFather on Telegram. Send /newbot, follow prompts, copy the API token."},
              {n:"2",title:"Get Chat ID",desc:"Send any message to your bot. Then visit: api.telegram.org/bot{TOKEN}/getUpdates and find your chat id."},
              {n:"3",title:"Enter Credentials",desc:"Paste your bot token and chat ID below, click Test Connection."},
              {n:"4",title:"Enable Alerts",desc:"Toggle on Grade A Alerts. Every A-grade signal from your watchlist fires automatically."},
            ].map(function(s,i){
              return(
                <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                    <div style={{width:24,height:24,borderRadius:"50%",background:B+"22",border:"1px solid "+B+"60",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:B}}>{s.n}</div>
                    <span style={{fontWeight:700,fontSize:10.5}}>{s.title}</span>
                  </div>
                  <div style={{color:MT,fontSize:9.5,lineHeight:1.65}}>{s.desc}</div>
                </div>
              );
            })}
          </div>

          {/* Credentials form */}
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:18,marginBottom:16}}>
            <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>BOT CREDENTIALS</div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div>
                <div style={{fontSize:8,color:MT,marginBottom:5}}>BOT TOKEN (from @BotFather)</div>
                <input type="text" placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz..." value={tgBotToken} onChange={function(e){setTgBotToken(e.target.value);}} style={{width:"100%",height:36}}/>
              </div>
              <div>
                <div style={{fontSize:8,color:MT,marginBottom:5}}>CHAT ID (your Telegram user ID)</div>
                <input type="text" placeholder="123456789" value={tgChatId} onChange={function(e){setTgChatId(e.target.value);}} style={{width:"100%",height:36}}/>
              </div>
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <button onClick={function(){saveTgCreds(tgBotToken,tgChatId);}} style={{background:G+"12",border:"1px solid "+G,color:G,padding:"9px 20px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:800}}>Save Credentials</button>
                <button onClick={tgTestSend} disabled={tgSending} style={{background:B+"12",border:"1px solid "+B,color:B,padding:"9px 20px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:700,opacity:tgSending?0.5:1}}>{tgSending?"Sending...":"Test Connection"}</button>
              </div>
              {tgTest&&<div style={{padding:"8px 12px",borderRadius:5,background:tgTest.includes("Connected")?G+"12":R+"12",border:"1px solid "+(tgTest.includes("Connected")?G+"40":R+"40"),color:tgTest.includes("Connected")?G:R,fontSize:10}}>{tgTest}</div>}
            </div>
          </div>

          {/* Alert settings */}
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:18,marginBottom:16}}>
            <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>ALERT SETTINGS</div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:"1px solid "+BD}}>
              <div>
                <div style={{fontWeight:600,fontSize:11}}>Grade A Signal Alerts</div>
                <div style={{color:MT,fontSize:9.5,marginTop:3}}>Auto-send when AI gives Grade A. Also scans your watchlist every 10 min on 4H.</div>
                {tgEnabled&&watchlist.length>0&&<div style={{color:G,fontSize:8.5,marginTop:4}}>Monitoring: {watchlist.slice(0,5).map(function(id){var c=COINS.find(function(x){return x.id===id;});return c?c.sym:"?";}).join(", ")}</div>}
              </div>
              <button onClick={function(){setTgEnabled(function(e){return !e;});}} style={{background:tgEnabled?G+"18":S3,border:"1px solid "+(tgEnabled?G:BD),color:tgEnabled?G:MT,padding:"6px 18px",borderRadius:20,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:700,minWidth:70}}>{tgEnabled?"ON":"OFF"}</button>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:"1px solid "+BD}}>
              <div>
                <div style={{fontWeight:600,fontSize:11}}>Price Alert Notifications</div>
                <div style={{color:MT,fontSize:9.5,marginTop:3}}>Sends Telegram message when price alert triggers</div>
              </div>
              <Tag label="Coming Soon" color={MT}/>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0"}}>
              <div>
                <div style={{fontWeight:600,fontSize:11}}>Daily Market Summary</div>
                <div style={{color:MT,fontSize:9.5,marginTop:3}}>Morning briefing with top signals</div>
              </div>
              <Tag label="Coming Soon" color={MT}/>
            </div>
          </div>

          {/* Recent sent */}
          {analysis&&analysis._tgSent&&(
            <div style={{background:G+"0d",border:"1px solid "+G+"40",borderRadius:8,padding:14}}>
              <div style={{fontSize:8.5,color:G,fontWeight:700,marginBottom:6}}>LAST TELEGRAM ALERT SENT</div>
              <div style={{fontSize:10.5,color:TX}}>{coin.sym} {analysis.signal} - Grade {analysis.signalQuality} - {analysis.confidence}% confidence</div>
            </div>
          )}

          <div style={{marginTop:16,padding:"12px 14px",background:S2,border:"1px solid "+BD,borderRadius:7,fontSize:9,color:MT,lineHeight:1.7}}>
            <b style={{color:TX}}>Privacy:</b> Your bot token and chat ID are stored only in your browser (localStorage). They are never sent to our servers. All Telegram messages go directly from your browser to the Telegram API.
          </div>
        </div>
      )}

      {/* ====== TIER 3: SOCIAL SIGNALS ====== */}
      {tab==="social"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1200,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
            <div>
              <div style={{color:TX,fontSize:13,fontWeight:700}}>SOCIAL SIGNAL LAYER</div>
              <div style={{color:MT,fontSize:9.5,marginTop:2}}>LunarCrush social metrics. Catches momentum plays that pure TA misses.</div>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <select value={socialCoin.id} onChange={function(e){setSocialCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{height:32,minWidth:140}}>
                {COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym})</option>;})}
              </select>
              <button onClick={function(){loadSocialFn(socialCoin);}} className="btn">{socialLoading?"Loading...":"Refresh"}</button>
            </div>
          </div>

          {/* All coins social overview */}
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14,marginBottom:20,overflowX:"auto"}}>
            <div style={{fontSize:8.5,color:MT,marginBottom:12}}>SOCIAL OVERVIEW - ALL COINS</div>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?600:"auto"}}>
              <thead>
                <tr>{["COIN","GALAXY SCORE","ALT RANK","SOCIAL VOL 24H","SENTIMENT","24H CHANGE","TRENDING","SIGNAL"].map(function(h){return <th key={h} style={{color:DM,fontSize:7.5,padding:"5px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr>
              </thead>
              <tbody>
                {COINS.map(function(c){
                  var sd=socialData[c.id]||SOCIAL_MOCK[c.id]||{galaxyScore:50,altRank:50,socialVolume:0,sentiment:0.5,change24h:0,trending:false};
                  var sigColor=sd.galaxyScore>65?G:sd.galaxyScore<40?R:AM;
                  var sig=sd.galaxyScore>65?"BULLISH":sd.galaxyScore<40?"BEARISH":"NEUTRAL";
                  return(
                    <tr key={c.id} className="hr">
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:3,height:18,background:c.col,borderRadius:2}}/><span style={{fontWeight:700,fontSize:11}}>{c.sym}</span></div>
                      </td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                        <div style={{display:"flex",alignItems:"center",gap:8}}>
                          <div style={{width:50,background:BD,borderRadius:2,height:5,overflow:"hidden"}}><div style={{width:sd.galaxyScore+"%",height:"100%",background:sigColor}}/></div>
                          <span style={{color:sigColor,fontWeight:700,fontSize:10}}>{sd.galaxyScore}</span>
                        </div>
                      </td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontSize:10,color:MT}}>#{sd.altRank}</td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,fontSize:10,color:MT}}>{(sd.socialVolume||0).toLocaleString()}</td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <div style={{width:40,background:BD,borderRadius:2,height:5,overflow:"hidden"}}><div style={{width:(sd.sentiment||0.5)*100+"%",height:"100%",background:sd.sentiment>0.6?G:sd.sentiment<0.4?R:AM}}/></div>
                          <span style={{fontSize:9.5,color:sd.sentiment>0.6?G:sd.sentiment<0.4?R:AM}}>{((sd.sentiment||0.5)*100).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD,color:pc(sd.change24h),fontWeight:700,fontSize:10}}>{sd.change24h>=0?"+":""}{sd.change24h}%</td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}>{sd.trending?<Tag label="TRENDING" color={AM}/>:<span style={{color:MT,fontSize:9}}>-</span>}</td>
                      <td style={{padding:"10px 10px",borderBottom:"1px solid "+BD}}><Tag label={sig} color={sigColor}/></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Detailed view for selected coin */}
          {(function(){
            var sd=socialData[socialCoin.id]||SOCIAL_MOCK[socialCoin.id]||{galaxyScore:50,altRank:50,socialVolume:0,sentiment:0.5,change24h:0,trending:false};
            return(
              <div>
                <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:12}}>DETAILED: {socialCoin.name.toUpperCase()}</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:10,marginBottom:20}}>
                  {[
                    {l:"GALAXY SCORE",v:sd.galaxyScore,max:100,c:sd.galaxyScore>65?G:sd.galaxyScore<40?R:AM,desc:"Overall social + technical score"},
                    {l:"ALT RANK",v:"#"+sd.altRank,c:sd.altRank<10?G:sd.altRank<30?AM:MT,desc:"Rank by social activity vs market cap"},
                    {l:"SOCIAL VOLUME",v:(sd.socialVolume||0).toLocaleString(),c:CY,desc:"Mentions, posts, engagements 24h"},
                    {l:"SENTIMENT",v:((sd.sentiment||0.5)*100).toFixed(0)+"%",c:sd.sentiment>0.6?G:sd.sentiment<0.4?R:AM,desc:"Positive vs negative social ratio"},
                  ].map(function(m,i){
                    return(
                      <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"12px 14px"}}>
                        <div style={{color:MT,fontSize:8,letterSpacing:1.5,marginBottom:6}}>{m.l}</div>
                        <div style={{color:m.c,fontSize:22,fontWeight:800,marginBottom:4}}>{m.v}</div>
                        <div style={{color:MT,fontSize:8.5,lineHeight:1.5}}>{m.desc}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Social signal interpretation */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                  <div style={{fontSize:8.5,color:MT,marginBottom:12}}>SOCIAL SIGNAL INTERPRETATION</div>
                  <div style={{display:"flex",flexDirection:"column",gap:8}}>
                    {[
                      {label:"Galaxy Score "+sd.galaxyScore+"/100",status:sd.galaxyScore>65?"BULLISH":sd.galaxyScore<40?"BEARISH":"NEUTRAL",desc:sd.galaxyScore>65?"Strong social momentum. Community is actively bullish. Historically precedes price increases.":sd.galaxyScore<40?"Weak social engagement. Low interest from community. Often precedes sideways or down moves.":"Moderate social activity. No clear directional bias from social data.",color:sd.galaxyScore>65?G:sd.galaxyScore<40?R:AM},
                      {label:"Social Volume 24h Change: "+sd.change24h+"%",status:sd.change24h>20?"SPIKING":sd.change24h>0?"GROWING":sd.change24h<-20?"COLLAPSING":"DECLINING",desc:sd.change24h>20?"Volume spike often precedes 24-72h price movement. Watch for breakout.":sd.change24h>0?"Steady growth in social attention. Gradual accumulation signal.":"Declining social interest. Reduced attention often correlates with price weakness.",color:sd.change24h>20?AM:sd.change24h>0?G:R},
                      {label:"Sentiment: "+((sd.sentiment||0.5)*100).toFixed(0)+"%",status:(sd.sentiment||0.5)>0.65?"VERY BULLISH":(sd.sentiment||0.5)>0.5?"MILDLY BULLISH":(sd.sentiment||0.5)<0.35?"VERY BEARISH":"MILDLY BEARISH",desc:"Ratio of positive-to-negative social posts. Contrarian note: extreme sentiment (>80% or <20%) can signal reversal.",color:(sd.sentiment||0.5)>0.6?G:(sd.sentiment||0.5)<0.4?R:AM},
                      {label:"Trending Status",status:sd.trending?"TRENDING":"NOT TRENDING",desc:sd.trending?"Currently trending on social platforms. Increased visibility often drives retail interest and short-term price action.":"Not in trending lists. Organic, lower-noise signal environment.",color:sd.trending?AM:MT},
                    ].map(function(item,i){
                      return(
                        <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"10px 0",borderBottom:"1px solid "+BD,gap:12}}>
                          <div style={{flex:1}}>
                            <div style={{fontSize:10,fontWeight:600,marginBottom:3}}>{item.label}</div>
                            <div style={{color:MT,fontSize:9.5,lineHeight:1.55}}>{item.desc}</div>
                          </div>
                          <Tag label={item.status} color={item.color}/>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{marginTop:12,padding:"8px 12px",background:S3,borderRadius:5,fontSize:9,color:MT,lineHeight:1.65}}>
                    Social data source: LunarCrush API (free tier). Demo data shown when API unavailable. Social signals are one input layer -- always combine with technical analysis.
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ====== TIER 3: ON-CHAIN / WHALE ALERTS ====== */}
      {tab==="onchain"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1100,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
            <div>
              <div style={{color:TX,fontSize:13,fontWeight:700}}>ON-CHAIN WHALE TRACKER</div>
              <div style={{color:MT,fontSize:9.5,marginTop:2}}>Large transactions $1M+ moving to/from exchanges. Exchange deposits = sell pressure. Withdrawals = hold signal.</div>
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              <select value={whaleMin} onChange={function(e){setWhaleMin(parseInt(e.target.value));}} style={{height:32,minWidth:130}}>
                <option value={1000000}>Min $1M+</option>
                <option value={5000000}>Min $5M+</option>
                <option value={10000000}>Min $10M+</option>
                <option value={50000000}>Min $50M+</option>
              </select>
              {["all","bullish","bearish","neutral"].map(function(f){
                var col=f==="bullish"?G:f==="bearish"?R:f==="neutral"?AM:MT;
                return <button key={f} onClick={function(){setWhaleFilter(f);}} style={{height:32,padding:"0 12px",border:"1px solid "+(whaleFilter===f?col:BD),background:whaleFilter===f?col+"18":"transparent",color:whaleFilter===f?col:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9.5,fontWeight:700}}>{f.toUpperCase()}</button>;
              })}
              <button onClick={loadWhalesFn} className="btn">{whaleLoading?"Loading...":"Refresh"}</button>
            </div>
          </div>

          {/* Signal legend */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:16}}>
            {[
              {type:"Exchange Deposit",dir:"bearish",col:R,desc:"Whale moving coins TO exchange. Preparing to sell. Bearish short-term signal.",icon:"->"},
              {type:"Exchange Withdrawal",dir:"bullish",col:G,desc:"Whale pulling coins OFF exchange. Moving to cold storage. Bullish signal (hodling).",icon:"<-"},
              {type:"Transfer",dir:"neutral",col:AM,desc:"Wallet-to-wallet transfer. Direction unclear. Watch for follow-up exchange deposits.",icon:"<>"},
            ].map(function(s,i){
              return(
                <div key={i} style={{background:S2,border:"1px solid "+s.col+"40",borderRadius:7,padding:"10px 12px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                    <span style={{color:s.col,fontSize:14,fontWeight:800}}>{s.icon}</span>
                    <Tag label={s.dir.toUpperCase()} color={s.col}/>
                  </div>
                  <div style={{color:TX,fontSize:10,fontWeight:600,marginBottom:4}}>{s.type}</div>
                  <div style={{color:MT,fontSize:8.5,lineHeight:1.55}}>{s.desc}</div>
                </div>
              );
            })}
          </div>

          {/* Stats bar */}
          {whales.length>0&&(function(){
            var bull=whales.filter(function(w){return whaleSentiment(w)==="bullish";}).length;
            var bear=whales.filter(function(w){return whaleSentiment(w)==="bearish";}).length;
            var neut=whales.length-bull-bear;
            var totalUsd=whales.reduce(function(s,w){return s+w.amountUsd;},0);
            return(
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:9,marginBottom:16}}>
                {[
                  {l:"TOTAL VOLUME",v:fb(totalUsd),c:CY},
                  {l:"BULLISH TXs",v:bull,c:G},
                  {l:"BEARISH TXs",v:bear,c:R},
                  {l:"NEUTRAL TXs",v:neut,c:AM},
                  {l:"NET SIGNAL",v:bull>bear?"BULLISH":bear>bull?"BEARISH":"NEUTRAL",c:bull>bear?G:bear>bull?R:AM},
                ].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"10px 12px"}}><div style={{color:MT,fontSize:8,letterSpacing:1.5,marginBottom:4}}>{s.l}</div><div style={{color:s.c,fontSize:16,fontWeight:800}}>{s.v}</div></div>;}) }
              </div>
            );
          })()}

          {/* Transaction feed */}
          {whaleLoading&&<div style={{textAlign:"center",padding:40}}><Spin size={24}/><div style={{color:MT,marginTop:12}}>Loading whale transactions...</div></div>}
          {!whaleLoading&&(
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?620:"auto"}}>
                <thead><tr>{["TIME","COIN","AMOUNT","USD VALUE","FROM","TO","TYPE","SIGNAL"].map(function(h){return <th key={h} style={{color:DM,fontSize:7.5,padding:"8px 12px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                <tbody>
                  {whales.filter(function(w){return whaleFilter==="all"||whaleSentiment(w)===whaleFilter;}).map(function(w,i){
                    var sent=whaleSentiment(w);
                    var sentCol=sent==="bullish"?G:sent==="bearish"?R:AM;
                    var ago=Math.floor((Date.now()-w.ts)/60000);
                    var agoStr=ago<60?ago+"m ago":Math.floor(ago/60)+"h ago";
                    return(
                      <tr key={i} className="hr">
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{agoStr}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:11}}>{(w.symbol||"").toUpperCase()}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,fontSize:10}}>{fd(w.amount,0)}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,color:CY,fontWeight:700,fontSize:10}}>{fb(w.amountUsd)}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,fontSize:9.5,color:w.from==="unknown"?MT:AM}}>{w.from}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,fontSize:9.5,color:w.to==="unknown"?MT:CY}}>{w.to}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{(w.type||"").replace(/_/g," ")}</td>
                        <td style={{padding:"10px 12px",borderBottom:"1px solid "+BD}}><Tag label={sent.toUpperCase()} color={sentCol}/></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div style={{marginTop:12,padding:"10px 14px",background:S2,border:"1px solid "+BD,borderRadius:7,fontSize:9,color:MT,lineHeight:1.7}}>
            Data source: Whale Alert API (public demo tier). Transactions over minimum threshold. Demo data when API unavailable. On-chain data is one signal layer -- combine with TA for best results.
          </div>
        </div>
      )}

      {/* ====== TIER 3: PAPER TRADING ====== */}
      {tab==="paper"&&(function(){
        var livePrices={};
        coins.forEach(function(c){livePrices[c.id]=c.current_price;});
        var totalPaperVal=paperPortfolioValue(paper,coins);
        var totalPaperPnl=totalPaperVal-paper.startVal;
        var totalPaperPct=(totalPaperVal/paper.startVal-1)*100;
        var closedTrades=paper.trades.filter(function(t){return t.pnl!=null;});
        var paperWins=closedTrades.filter(function(t){return t.pnl>0;});
        var paperWR=closedTrades.length>0?(paperWins.length/closedTrades.length*100).toFixed(1):null;
        var livePC=coins.find(function(c){return c.id===paperCoin.id;});
        var liveLevNotional=livePC?(paper.cash*(orderMarginPct/100))*orderLeverage:0;
        var liqEst=livePC?calcLiqPrice(livePC.current_price,orderLeverage,orderDir):null;
        return(
          <div style={{padding:isMobile?12:18,maxWidth:1200,margin:"0 auto"}} className="fu">
            {/* Header */}
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
              <div>
                <div style={{color:TX,fontSize:13,fontWeight:700}}>PAPER TRADING PRO</div>
                <div style={{color:MT,fontSize:9.5,marginTop:2}}>$10,000 virtual. Market, Limit, Stop, OCO, Trailing, Leverage 1x-100x, DCA & Grid Bots.</div>
              </div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                {["trade","orders","positions","bots","history"].map(function(pt){
                  var badge=pt==="orders"&&paper.orders&&paper.orders.length?paper.orders.length:pt==="positions"&&paper.positions?Object.keys(paper.positions).length:pt==="bots"&&paper.bots?paper.bots.length:0;
                  return(
                    <button key={pt} onClick={function(){setPaperTab(pt);}} style={{height:30,padding:"0 12px",border:"1px solid "+(paperTab===pt?G:BD),background:paperTab===pt?G+"12":"transparent",color:paperTab===pt?G:MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700,position:"relative"}}>
                      {pt.toUpperCase()}
                      {badge>0&&<span style={{position:"absolute",top:-5,right:-5,background:R,color:"#fff",fontSize:7,fontWeight:800,borderRadius:"50%",width:12,height:12,display:"flex",alignItems:"center",justifyContent:"center"}}>{badge}</span>}
                    </button>
                  );
                })}
                <button onClick={paperReset} style={{height:30,padding:"0 12px",border:"1px solid "+R+"50",color:R,background:"transparent",borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>RESET</button>
              </div>
            </div>

            {/* Account summary */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:8,marginBottom:14}}>
              {[
                {l:"BALANCE",v:"$"+fd(totalPaperVal),c:TX},
                {l:"P&L",v:(totalPaperPnl>=0?"+":"")+"$"+fd(totalPaperPnl),c:pc(totalPaperPnl),sub:fp(totalPaperPct)},
                {l:"CASH",v:"$"+fd(paper.cash),c:B},
                {l:"WIN RATE",v:paperWR!=null?paperWR+"%":"--",c:paperWR!=null?parseFloat(paperWR)>50?G:R:MT},
                {l:"TRADES",v:closedTrades.length},
                {l:"OPEN POS",v:Object.keys(paper.positions).length,c:AM},
                {l:"ORDERS",v:(paper.orders&&paper.orders.length)||0,c:CY},
                {l:"BOTS",v:(paper.bots&&paper.bots.filter(function(b){return b.active;}).length)||0,c:PU},
              ].map(function(s,i){
                return(
                  <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"9px 11px"}}>
                    <div style={{color:MT,fontSize:7.5,letterSpacing:1.5,marginBottom:4}}>{s.l}</div>
                    <div style={{color:s.c||TX,fontSize:15,fontWeight:800}}>{s.v}</div>
                    {s.sub&&<div style={{color:s.c,fontSize:9,marginTop:2}}>{s.sub}</div>}
                  </div>
                );
              })}
            </div>

            {/* ===== TRADE TAB ===== */}
            {paperTab==="trade"&&(
              <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 320px",gap:16}}>
                {/* Order form */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
                  <div style={{fontSize:9,color:MT,letterSpacing:1.5,marginBottom:14}}>PLACE ORDER</div>

                  {/* Coin selector */}
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:8,color:MT,marginBottom:5}}>COIN</div>
                    <select value={paperCoin.id} onChange={function(e){setPaperCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{width:"100%",height:34}}>
                      {COINS.map(function(c){return <option key={c.id} value={c.id}>{c.name} ({c.sym}) - {livePC&&livePC.id===c.id?fpr(livePC.current_price):"--"}</option>;})}
                    </select>
                  </div>

                  {/* Order type selector */}
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:8,color:MT,marginBottom:6}}>ORDER TYPE</div>
                    <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                      {["MARKET","LIMIT","STOP","STOP_LIMIT","OCO","TRAILING"].map(function(ot){
                        var label=ot==="STOP_LIMIT"?"STOP-LIMIT":ot;
                        var col=ot==="MARKET"?G:ot==="LIMIT"?B:ot==="STOP"?R:ot==="STOP_LIMIT"?AM:ot==="OCO"?PU:CY;
                        return(
                          <button key={ot} onClick={function(){setOrderType(ot);}} style={{padding:"4px 10px",border:"1px solid "+(orderType===ot?col:BD),background:orderType===ot?col+"18":"transparent",color:orderType===ot?col:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {/* Order type descriptions */}
                    <div style={{fontSize:8.5,color:MT,marginTop:6,padding:"6px 8px",background:S3,borderRadius:4,lineHeight:1.6}}>
                      {orderType==="MARKET"&&"Executes immediately at current live price."}
                      {orderType==="LIMIT"&&"Places a pending order. Executes when price reaches your target. Buy below, sell above current."}
                      {orderType==="STOP"&&"Stop-Market: triggers a market order when price hits your stop. Used for breakout entries."}
                      {orderType==="STOP_LIMIT"&&"Two-price order: triggers at stop price, then executes at limit price. More control, may not fill."}
                      {orderType==="OCO"&&"One-Cancels-Other: place two orders. When one triggers, the other auto-cancels. Ideal for bracket trading."}
                      {orderType==="TRAILING"&&"Dynamic stop that follows price. Set trail distance %. Stop moves up (long) or down (short) as price moves favorably."}
                    </div>
                  </div>

                  {/* Direction + Leverage */}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                    <div>
                      <div style={{fontSize:8,color:MT,marginBottom:5}}>DIRECTION</div>
                      <div style={{display:"flex",gap:6}}>
                        {["LONG","SHORT"].map(function(d){
                          return <button key={d} onClick={function(){setOrderDir(d);}} style={{flex:1,height:34,border:"1px solid "+(orderDir===d?(d==="LONG"?G:R):BD),background:orderDir===d?(d==="LONG"?G+"18":R+"18"):"transparent",color:orderDir===d?(d==="LONG"?G:R):MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:800}}>{d}</button>;
                        })}
                      </div>
                    </div>
                    <div>
                      <div style={{fontSize:8,color:MT,marginBottom:5}}>LEVERAGE</div>
                      <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                        {[1,2,5,10,20,50,100].map(function(lv){
                          return <button key={lv} onClick={function(){setOrderLeverage(lv);}} style={{height:34,minWidth:34,padding:"0 6px",border:"1px solid "+(orderLeverage===lv?AM:BD),background:orderLeverage===lv?AM+"18":"transparent",color:orderLeverage===lv?AM:MT,borderRadius:4,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>{lv}x</button>;
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Margin % */}
                  <div style={{marginBottom:12}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                      <span style={{fontSize:8,color:MT}}>MARGIN (% of cash)</span>
                      <span style={{fontSize:8.5,color:CY}}>Margin: ${fd(paper.cash*(orderMarginPct/100))} | Notional: ${fd(liveLevNotional)}</span>
                    </div>
                    <input type="range" min="5" max="100" step="5" value={orderMarginPct} onChange={function(e){setOrderMarginPct(parseInt(e.target.value));}} style={{width:"100%",accentColor:G,height:4,background:BD,outline:"none",cursor:"pointer"}}/>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:8,color:MT,marginTop:3}}>
                      <span>5%</span><span style={{color:G,fontWeight:700}}>{orderMarginPct}%</span><span>100%</span>
                    </div>
                  </div>

                  {/* Price inputs based on order type */}
                  {(orderType==="LIMIT"||orderType==="STOP"||orderType==="STOP_LIMIT"||orderType==="OCO")&&(
                    <div style={{display:"grid",gridTemplateColumns:orderType==="STOP_LIMIT"||orderType==="OCO"?"1fr 1fr":"1fr",gap:8,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:8,color:MT,marginBottom:5}}>{orderType==="LIMIT"?"LIMIT PRICE":orderType==="OCO"?"PRICE 1 (LIMIT/STOP)":"STOP PRICE"}</div>
                        <input type="number" placeholder={livePC?fpr(livePC.current_price):""} value={orderTrigger} onChange={function(e){setOrderTrigger(e.target.value);}} style={{width:"100%",height:32}}/>
                      </div>
                      {orderType==="STOP_LIMIT"&&(
                        <div>
                          <div style={{fontSize:8,color:MT,marginBottom:5}}>LIMIT PRICE</div>
                          <input type="number" placeholder="exec price" value={orderLimit} onChange={function(e){setOrderLimit(e.target.value);}} style={{width:"100%",height:32}}/>
                        </div>
                      )}
                      {orderType==="OCO"&&(
                        <div>
                          <div style={{fontSize:8,color:MT,marginBottom:5}}>PRICE 2 (COUNTER)</div>
                          <input type="number" placeholder="counter price" value={orderTrigger2} onChange={function(e){setOrderTrigger2(e.target.value);}} style={{width:"100%",height:32}}/>
                        </div>
                      )}
                    </div>
                  )}
                  {orderType==="TRAILING"&&(
                    <div style={{marginBottom:12}}>
                      <div style={{fontSize:8,color:CY,marginBottom:5}}>TRAIL DISTANCE %</div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <input type="number" min="0.5" max="20" step="0.5" value={orderTrail} onChange={function(e){setOrderTrail(parseFloat(e.target.value)||2);}} style={{width:80,height:32}}/>
                        <span style={{fontSize:9,color:MT}}>% = {livePC?fpr(livePC.current_price*(orderTrail/100)):"--"} from entry</span>
                      </div>
                    </div>
                  )}

                  {/* SL / TP */}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
                    <div>
                      <div style={{fontSize:8,color:R,marginBottom:4}}>STOP LOSS %</div>
                      <input type="number" value={orderSL} min="0" max="90" onChange={function(e){setOrderSL(parseFloat(e.target.value)||0);}} style={{width:"100%",height:30}}/>
                      {livePC&&orderSL>0&&<div style={{fontSize:7.5,color:R,marginTop:2}}>{orderDir==="LONG"?"Below: "+fpr(livePC.current_price*(1-orderSL/100)):"Above: "+fpr(livePC.current_price*(1+orderSL/100))}</div>}
                    </div>
                    <div>
                      <div style={{fontSize:8,color:G,marginBottom:4}}>TAKE PROFIT %</div>
                      <input type="number" value={orderTP} min="0" max="1000" onChange={function(e){setOrderTP(parseFloat(e.target.value)||0);}} style={{width:"100%",height:30}}/>
                      {livePC&&orderTP>0&&<div style={{fontSize:7.5,color:G,marginTop:2}}>{orderDir==="LONG"?"Above: "+fpr(livePC.current_price*(1+orderTP/100)):"Below: "+fpr(livePC.current_price*(1-orderTP/100))}</div>}
                    </div>
                  </div>

                  {/* Liquidation price warning */}
                  {orderLeverage>1&&liqEst!=null&&(
                    <div style={{padding:"7px 10px",background:R+"0d",border:"1px solid "+R+"30",borderRadius:5,marginBottom:12,fontSize:9}}>
                      <span style={{color:MT}}>Liquidation price: </span>
                      <span style={{color:R,fontWeight:700}}>{fpr(liqEst)}</span>
                      <span style={{color:MT}}> ({orderDir==="LONG"?"price drops ":"price rises "}{(100/orderLeverage).toFixed(1)}%)</span>
                    </div>
                  )}

                  {/* Submit button */}
                  <button onClick={paperSubmitOrder} disabled={paper.cash<5} style={{width:"100%",padding:"12px",background:orderDir==="LONG"?G+"18":R+"18",border:"1px solid "+(orderDir==="LONG"?G:R),color:orderDir==="LONG"?G:R,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:12,fontWeight:800,letterSpacing:1,opacity:paper.cash<5?0.4:1}}>
                    {orderType==="MARKET"?("MARKET "+orderDir+" "+paperCoin.sym+(orderLeverage>1?" x"+orderLeverage:"")):("PLACE "+orderType.replace("_"," ")+" ORDER")}
                  </button>
                </div>

                {/* Live prices sidebar */}
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {livePC&&(
                    <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                      <div style={{fontSize:8.5,color:MT,marginBottom:10}}>{livePC.name} LIVE DATA</div>
                      {[
                        {l:"Price",v:fpr(livePC.current_price),c:TX},
                        {l:"24h Change",v:fp(livePC.price_change_percentage_24h),c:pc(livePC.price_change_percentage_24h)},
                        {l:"24h High",v:fpr(livePC.high_24h),c:G},
                        {l:"24h Low",v:fpr(livePC.low_24h),c:R},
                        {l:"Market Cap",v:fb(livePC.market_cap),c:MT},
                      ].map(function(s,i){return <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid "+BD}}><span style={{color:MT,fontSize:9.5}}>{s.l}</span><span style={{color:s.c,fontWeight:600,fontSize:10}}>{s.v}</span></div>;})}
                    </div>
                  )}
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                    <div style={{fontSize:8.5,color:MT,marginBottom:10}}>ORDER TYPES GUIDE</div>
                    {[
                      {t:"MARKET",c:G,d:"Instant fill at live price"},
                      {t:"LIMIT",c:B,d:"Wait for your target price"},
                      {t:"STOP",c:R,d:"Trigger breakout entry"},
                      {t:"STOP-LIMIT",c:AM,d:"Stop + limit combo"},
                      {t:"OCO",c:PU,d:"Bracket: profit + stop"},
                      {t:"TRAILING",c:CY,d:"Dynamic moving stop"},
                    ].map(function(x,i){
                      return(
                        <div key={i} style={{display:"flex",gap:8,alignItems:"center",padding:"5px 0",borderBottom:"1px solid "+BD}}>
                          <div style={{width:6,height:6,borderRadius:"50%",background:x.c,flexShrink:0}}/>
                          <span style={{color:x.c,fontSize:9,fontWeight:700,width:70,flexShrink:0}}>{x.t}</span>
                          <span style={{color:MT,fontSize:8.5}}>{x.d}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ===== ORDERS TAB ===== */}
            {paperTab==="orders"&&(
              <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                <div style={{fontSize:8.5,color:MT,marginBottom:12}}>PENDING ORDERS ({(paper.orders&&paper.orders.length)||0})</div>
                {(!paper.orders||paper.orders.length===0)?(
                  <div style={{textAlign:"center",padding:40,color:MT}}>No pending orders. Place Limit, Stop, Stop-Limit or OCO orders in the Trade tab.</div>
                ):(
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?580:"auto"}}>
                      <thead><tr>{["COIN","TYPE","DIRECTION","MARGIN","TRIGGER","LIMIT","LEV","SL%","TP%","OCO PAIR","ACTION"].map(function(h){return <th key={h} style={{color:DM,fontSize:7.5,padding:"6px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                      <tbody>
                        {paper.orders.map(function(o,i){
                          var cfg=COINS.find(function(c){return c.id===o.coinId;});
                          return(
                            <tr key={i} className="hr">
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,fontWeight:700}}>{cfg?cfg.sym:o.coinId}</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}><Tag label={o.type.replace(/_/g," ")} color={o.type.includes("BUY")?G:R}/></td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}><Tag label={o.direction||"LONG"} color={o.direction==="SHORT"?R:G}/></td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:B,fontSize:10}}>${fd(o.marginUsd)}</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,fontWeight:600,fontSize:10}}>{fpr(o.triggerPrice)}</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:10}}>{o.limitPrice&&o.limitPrice!==o.triggerPrice?fpr(o.limitPrice):"--"}</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:AM,fontSize:10}}>{o.leverage||1}x</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:R,fontSize:10}}>{o.slPct||0}%</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:G,fontSize:10}}>{o.tpPct||0}%</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD,color:o.ocoId?PU:MT,fontSize:9}}>{o.ocoId?"Linked":"--"}</td>
                              <td style={{padding:"9px 10px",borderBottom:"1px solid "+BD}}><button onClick={function(){paperCancelOrderFn(o.id);}} style={{background:R+"18",border:"1px solid "+R+"50",color:R,padding:"2px 8px",borderRadius:3,cursor:"pointer",fontFamily:"inherit",fontSize:9,fontWeight:700}}>CANCEL</button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ===== POSITIONS TAB ===== */}
            {paperTab==="positions"&&(
              <div>
                {Object.keys(paper.positions).length===0?(
                  <div style={{textAlign:"center",padding:40,color:MT}}>No open positions.</div>
                ):(
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    {Object.keys(paper.positions).map(function(key){
                      var pos=paper.positions[key];
                      var lv=coins.find(function(c){return c.id===pos.coinId;});
                      var lp=lv?lv.current_price:pos.entryPrice;
                      var upnl=calcUPnL(pos,lp);
                      var upnlPct=(upnl/pos.margin)*100;
                      var liqHit=pos.liqPrice!=null&&(pos.direction==="LONG"?lp<pos.liqPrice*1.05:lp>pos.liqPrice*0.95);
                      return(
                        <div key={key} style={{background:S2,border:"1px solid "+(upnl>=0?G+"30":R+"30"),borderRadius:8,padding:14}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,flexWrap:"wrap",gap:8}}>
                            <div style={{display:"flex",alignItems:"center",gap:10}}>
                              <div style={{width:4,height:30,background:pos.col||MT,borderRadius:2}}/>
                              <div>
                                <div style={{display:"flex",alignItems:"center",gap:8}}>
                                  <span style={{fontWeight:800,fontSize:14}}>{pos.sym}</span>
                                  <Tag label={pos.direction} color={pos.direction==="LONG"?G:R}/>
                                  {pos.leverage>1&&<Tag label={pos.leverage+"x LEVERAGE"} color={AM}/>}
                                  {liqHit&&<Tag label="LIQ RISK" color={R}/>}
                                </div>
                                <div style={{color:MT,fontSize:8.5,marginTop:2}}>Qty: {pos.qty.toFixed(6)} | Notional: ${fd(pos.notional)}</div>
                              </div>
                            </div>
                            <div style={{textAlign:"right"}}>
                              <div style={{color:pc(upnl),fontWeight:800,fontSize:16}}>{upnl>=0?"+":""}${fd(upnl)}</div>
                              <div style={{color:pc(upnlPct),fontSize:11,fontWeight:700}}>{fp(upnlPct)}</div>
                            </div>
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:8,marginBottom:10}}>
                            {[
                              {l:"Entry",v:fpr(pos.entryPrice),c:TX},
                              {l:"Current",v:fpr(lp),c:pc(upnl)},
                              {l:"Margin",v:"$"+fd(pos.margin),c:B},
                              {l:"Stop Loss",v:pos.sl?fpr(pos.sl):"--",c:R},
                              {l:"Take Profit",v:pos.tp?fpr(pos.tp):"--",c:G},
                              {l:"Liq Price",v:pos.liqPrice?fpr(pos.liqPrice):"--",c:R},
                              {l:"Trail Dist",v:pos.trailDist?fpr(pos.trailDist):"--",c:CY},
                              {l:"Trail Peak",v:pos.trailPeak&&pos.trailDist?fpr(pos.trailPeak):"--",c:CY},
                            ].map(function(s,i){return <div key={i} style={{background:S3,borderRadius:5,padding:"6px 9px"}}><div style={{color:MT,fontSize:7.5,marginBottom:2}}>{s.l}</div><div style={{color:s.c,fontSize:10,fontWeight:600}}>{s.v}</div></div>;})}
                          </div>
                          <button onClick={function(){paperCloseFn(key);}} style={{width:"100%",padding:"9px",background:R+"18",border:"1px solid "+R+"60",color:R,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:700}}>
                            CLOSE POSITION @ {fpr(lp)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ===== BOTS TAB ===== */}
            {paperTab==="bots"&&(
              <div style={{display:"flex",flexDirection:"column",gap:16}}>
                {/* DCA Bot */}
                <div style={{background:S2,border:"1px solid "+G+"30",borderRadius:8,padding:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                    <div>
                      <div style={{color:G,fontSize:11,fontWeight:700}}>DCA BOT (Dollar Cost Averaging)</div>
                      <div style={{color:MT,fontSize:9,marginTop:2}}>Automatically buys a fixed USD amount when price drops X% or at timed intervals.</div>
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:12}}>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>COIN</div><select value={dcaCoin.id} onChange={function(e){setDcaCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{width:"100%",height:32}}>{COINS.map(function(c){return <option key={c.id} value={c.id}>{c.sym}</option>;})}</select></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>USD PER BUY</div><input type="number" value={dcaUsd} onChange={function(e){setDcaUsd(parseFloat(e.target.value)||100);}} style={{width:"100%",height:32}} min="10"/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>DROP % TRIGGER</div><input type="number" value={dcaDrop} onChange={function(e){setDcaDrop(parseFloat(e.target.value)||3);}} style={{width:"100%",height:32}} min="0.5" step="0.5"/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>INTERVAL (min)</div><input type="number" value={dcaInterval} onChange={function(e){setDcaInterval(parseInt(e.target.value)||60);}} style={{width:"100%",height:32}} min="1"/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>MAX BUYS</div><input type="number" value={dcaMaxBuys} onChange={function(e){setDcaMaxBuys(parseInt(e.target.value)||5);}} style={{width:"100%",height:32}} min="1"/></div>
                  </div>
                  <button onClick={paperAddDcaBot} style={{background:G+"12",border:"1px solid "+G+"60",color:G,padding:"9px 20px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:800}}>+ START DCA BOT</button>
                </div>

                {/* Grid Bot */}
                <div style={{background:S2,border:"1px solid "+CY+"30",borderRadius:8,padding:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                    <div>
                      <div style={{color:CY,fontSize:11,fontWeight:700}}>GRID BOT</div>
                      <div style={{color:MT,fontSize:9,marginTop:2}}>Places buy and sell orders at evenly spaced price levels. Profits from price oscillation.</div>
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:12}}>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>COIN</div><select value={gridCoin.id} onChange={function(e){setGridCoin(COINS.find(function(c){return c.id===e.target.value;})||COINS[0]);}} style={{width:"100%",height:32}}>{COINS.map(function(c){return <option key={c.id} value={c.id}>{c.sym}</option>;})}</select></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>LOWER PRICE</div><input type="number" placeholder="e.g. 80000" value={gridLow} onChange={function(e){setGridLow(e.target.value);}} style={{width:"100%",height:32}}/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>UPPER PRICE</div><input type="number" placeholder="e.g. 90000" value={gridHigh} onChange={function(e){setGridHigh(e.target.value);}} style={{width:"100%",height:32}}/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>GRID LEVELS</div><input type="number" value={gridCount} onChange={function(e){setGridCount(parseInt(e.target.value)||5);}} style={{width:"100%",height:32}} min="3" max="20"/></div>
                    <div><div style={{fontSize:8,color:MT,marginBottom:4}}>USD PER GRID</div><input type="number" value={gridUsdPerGrid} onChange={function(e){setGridUsdPerGrid(parseFloat(e.target.value)||100);}} style={{width:"100%",height:32}} min="10"/></div>
                  </div>
                  {gridLow&&gridHigh&&parseFloat(gridLow)<parseFloat(gridHigh)&&(
                    <div style={{marginBottom:12,padding:"8px 10px",background:S3,borderRadius:5,fontSize:9,color:MT}}>
                      Grid step: ${fd((parseFloat(gridHigh)-parseFloat(gridLow))/gridCount,2)} | Total investment: ${fd(gridCount*gridUsdPerGrid)}
                    </div>
                  )}
                  <button onClick={paperAddGridBot} style={{background:CY+"12",border:"1px solid "+CY+"60",color:CY,padding:"9px 20px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:800}}>+ START GRID BOT</button>
                </div>

                {/* Active bots */}
                {paper.bots&&paper.bots.length>0&&(
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                    <div style={{fontSize:8.5,color:MT,marginBottom:12}}>ACTIVE BOTS ({paper.bots.length})</div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>
                      {paper.bots.map(function(bot){
                        var lcoin=COINS.find(function(c){return c.id===bot.coinId;});
                        var col=bot.type==="DCA"?G:CY;
                        return(
                          <div key={bot.id} style={{background:S3,border:"1px solid "+col+"30",borderRadius:6,padding:"10px 13px"}}>
                            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                                <Tag label={bot.type} color={col}/>
                                <span style={{fontWeight:700,fontSize:11}}>{bot.sym}</span>
                                {bot.type==="DCA"&&<span style={{color:MT,fontSize:9}}>${bot.usdPerBuy}/buy | {bot.dropPct}% drop | {bot.buyCount}/{bot.maxBuys} buys</span>}
                                {bot.type==="GRID"&&<span style={{color:MT,fontSize:9}}>${bot.lowerPrice.toFixed(0)}-${bot.upperPrice.toFixed(0)} | {bot.gridCount} levels</span>}
                              </div>
                              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                                <Tag label={bot.active?"RUNNING":"PAUSED"} color={bot.active?G:MT}/>
                                <button onClick={function(){paperToggleBot(bot.id);}} style={{background:S2,border:"1px solid "+BD,color:MT,padding:"2px 8px",borderRadius:3,cursor:"pointer",fontFamily:"inherit",fontSize:9}}>{bot.active?"PAUSE":"RESUME"}</button>
                                <button onClick={function(){paperDeleteBot(bot.id);}} style={{background:"transparent",border:"none",color:R,cursor:"pointer",fontSize:13}}>x</button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ===== HISTORY TAB ===== */}
            {paperTab==="history"&&(
              <div>
                {closedTrades.length===0?(
                  <div style={{textAlign:"center",padding:40,color:MT}}>No closed trades yet.</div>
                ):(
                  <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?620:"auto"}}>
                      <thead><tr>{["TIME","TYPE","COIN","DIR","LEV","ENTRY","CLOSE","MARGIN","P&L","ROI","EXIT"].map(function(h){return <th key={h} style={{color:DM,fontSize:7.5,padding:"7px 10px",textAlign:"left",borderBottom:"1px solid "+BD,fontWeight:500}}>{h}</th>;})}</tr></thead>
                      <tbody>
                        {closedTrades.slice().reverse().map(function(t,i){
                          return(
                            <tr key={i} className="hr">
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:MT,fontSize:9}}>{new Date(t.ts).toLocaleString()}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD}}><Tag label={t.type} color={t.pnl>=0?G:R}/></td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,fontWeight:700,fontSize:11}}>{t.coin}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD}}><Tag label={t.direction||"LONG"} color={t.direction==="SHORT"?R:G}/></td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:AM,fontSize:10}}>{t.leverage||1}x</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,fontSize:10}}>{fpr(t.entryPrice)}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,fontSize:10}}>{t.closePrice?fpr(t.closePrice):"--"}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:B,fontSize:10}}>${fd(t.margin||t.usd)}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:t.pnl>=0?G:R,fontWeight:700,fontSize:10}}>{t.pnl>=0?"+":""}${fd(t.pnl)}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:t.pnlPct>=0?G:R,fontWeight:700,fontSize:10}}>{fp(t.pnlPct)}</td>
                              <td style={{padding:"8px 10px",borderBottom:"1px solid "+BD,color:t.reason==="liquidated"?R:t.reason==="stop-loss"?R:t.reason==="take-profit"?G:t.reason==="trailing-stop"?CY:MT,fontSize:8.5}}>{(t.reason||"manual").replace(/-/g," ")}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {paperWR!=null&&(
                  <div style={{marginTop:12,padding:"12px 14px",background:S2,border:"1px solid "+BD,borderRadius:7,display:"flex",gap:20,flexWrap:"wrap"}}>
                    <div><div style={{color:MT,fontSize:8,marginBottom:3}}>WIN RATE</div><div style={{color:parseFloat(paperWR)>50?G:R,fontSize:18,fontWeight:800}}>{paperWR}%</div></div>
                    <div><div style={{color:MT,fontSize:8,marginBottom:3}}>CLOSED TRADES</div><div style={{color:TX,fontSize:18,fontWeight:800}}>{closedTrades.length}</div></div>
                    <div><div style={{color:MT,fontSize:8,marginBottom:3}}>TOTAL RETURN</div><div style={{color:pc(totalPaperPct),fontSize:18,fontWeight:800}}>{fp(totalPaperPct)}</div></div>
                    <div><div style={{color:MT,fontSize:8,marginBottom:3}}>NET P&L</div><div style={{color:pc(totalPaperPnl),fontSize:18,fontWeight:800}}>{totalPaperPnl>=0?"+":""}${fd(totalPaperPnl)}</div></div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* ====== OPTIONS CHAIN ====== */}
      {tab==="options"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1400,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
            <div><div style={{color:TX,fontSize:13,fontWeight:700}}>OPTIONS CHAIN</div><div style={{color:MT,fontSize:9.5,marginTop:2}}>Black-Scholes pricing with Greeks. Nifty, Bank Nifty, Sensex and more.</div></div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
              <select value={optAsset.id} onChange={function(e){setOptAsset(INDIA_ASSETS.find(function(a){return a.id===e.target.value;})||INDIA_ASSETS[0]);}} style={{height:32,minWidth:150}}>
                {INDIA_ASSETS.slice(0,6).map(function(a){return <option key={a.id} value={a.id}>{a.sym}</option>;})}
                {US_STOCKS.slice(0,8).map(function(s){return <option key={s.id} value={s.id}>{s.sym} (US)</option>;})}
              </select>
              <select value={optExpiry} onChange={function(e){setOptExpiry(parseInt(e.target.value));}} style={{height:32,minWidth:100}}>
                <option value={7}>7 days</option><option value={14}>14 days</option><option value={28}>28 days (monthly)</option><option value={56}>56 days</option><option value={91}>91 days</option>
              </select>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:9,color:MT}}>IV</span>
                <input type="number" value={(optIV*100).toFixed(0)} min="5" max="150" onChange={function(e){setOptIV(parseFloat(e.target.value)/100||0.18);}} style={{width:55,height:32}}/>
                <span style={{fontSize:9,color:MT}}>%</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:9,color:MT}}>SPOT</span>
                <input type="number" value={optSpot} onChange={function(e){setOptSpot(parseFloat(e.target.value)||0);}} style={{width:90,height:32}}/>
              </div>
              <button onClick={buildOptChain} className="btn" style={{height:32}}>{optLoading?"Building...":"Refresh"}</button>
            </div>
          </div>

          {/* Summary bar */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:9,marginBottom:14}}>
            {[
              {l:"UNDERLYING",v:optAsset.sym,c:optAsset.col||CY},
              {l:"SPOT PRICE",v:fpr(optSpot),c:TX},
              {l:"LOT SIZE",v:optLotSize+" units",c:MT},
              {l:"EXPIRY",v:optExpiry+" days",c:AM},
              {l:"BASE IV",v:(optIV*100).toFixed(0)+"%",c:PU},
              {l:"TYPE",v:"European Style",c:MT},
            ].map(function(s,i){return <div key={i} style={{background:S2,border:"1px solid "+BD,borderRadius:7,padding:"9px 11px"}}><div style={{color:MT,fontSize:8,marginBottom:4}}>{s.l}</div><div style={{color:s.c,fontSize:12,fontWeight:700}}>{s.v}</div></div>;})}
          </div>

          {/* Chain table */}
          <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?800:"auto",fontSize:9.5}}>
              <thead>
                <tr>
                  <th colSpan={7} style={{padding:"8px 12px",textAlign:"center",color:G,borderBottom:"1px solid "+BD,background:G+"08",fontSize:9,fontWeight:700,letterSpacing:1}}>CALLS</th>
                  <th style={{padding:"8px 12px",textAlign:"center",color:TX,borderBottom:"1px solid "+BD,background:S3,fontSize:10,fontWeight:800}}>STRIKE</th>
                  <th colSpan={7} style={{padding:"8px 12px",textAlign:"center",color:R,borderBottom:"1px solid "+BD,background:R+"08",fontSize:9,fontWeight:700,letterSpacing:1}}>PUTS</th>
                </tr>
                <tr>
                  {["OI","VOL","DELTA","THETA","VEGA","IV%","PRICE","","PRICE","IV%","VEGA","THETA","DELTA","VOL","OI"].map(function(h,i){
                    var isStrike=i===7;
                    return <th key={i} style={{padding:"5px 8px",textAlign:isStrike?"center":"right",color:isStrike?TX:i<7?G+"aa":R+"aa",borderBottom:"1px solid "+BD,fontWeight:500,fontSize:8,whiteSpace:"nowrap"}}>{h}</th>;
                  })}
                </tr>
              </thead>
              <tbody>
                {optChain.map(function(row,i){
                  var atmStyle=row.atm?{background:G+"08",fontWeight:700}:{};
                  var itm_call=optSpot>row.strike;
                  var itm_put=optSpot<row.strike;
                  function cell(v,fmt,col){return <td style={Object.assign({},atmStyle,{padding:"8px 8px",borderBottom:"1px solid "+BD,textAlign:"right",color:col||TX,fontSize:9})}>{typeof v==="number"?v.toFixed(fmt||2):v}</td>;}
                  return(
                    <tr key={i} className="hr" style={row.atm?{background:G+"06"}:{}} onClick={function(){setOptSelected(row);}}>
                      {cell(row.call.oi,0,G+"99")}
                      {cell(row.call.vol,0,G+"99")}
                      {cell(row.call.delta,3,G)}
                      {cell(row.call.theta,3,R+"cc")}
                      {cell(row.call.vega,3,CY+"cc")}
                      {cell((row.call.iv*100).toFixed(1)+"%","",PU)}
                      <td style={Object.assign({},atmStyle,{padding:"8px 8px",borderBottom:"1px solid "+BD,textAlign:"right",color:itm_call?G:TX,fontWeight:itm_call?700:400,fontSize:10})}>
                        {row.call.price>=1?row.call.price.toFixed(2):row.call.price.toFixed(4)}
                      </td>
                      <td style={{padding:"6px 14px",borderBottom:"1px solid "+BD,textAlign:"center",fontWeight:800,fontSize:11,color:row.atm?G:TX,background:row.atm?G+"12":S3,whiteSpace:"nowrap"}}>
                        {row.strike.toFixed(0)}{row.atm&&<span style={{display:"block",fontSize:7,color:G}}>ATM</span>}
                      </td>
                      <td style={Object.assign({},atmStyle,{padding:"8px 8px",borderBottom:"1px solid "+BD,textAlign:"right",color:itm_put?R:TX,fontWeight:itm_put?700:400,fontSize:10})}>
                        {row.put.price>=1?row.put.price.toFixed(2):row.put.price.toFixed(4)}
                      </td>
                      {cell((row.put.iv*100).toFixed(1)+"%","",PU)}
                      {cell(row.put.vega,3,CY+"cc")}
                      {cell(row.put.theta,3,R+"cc")}
                      {cell(row.put.delta,3,R)}
                      {cell(row.put.vol,0,R+"99")}
                      {cell(row.put.oi,0,R+"99")}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Selected option detail */}
          {optSelected&&(
            <div style={{marginTop:14,background:S2,border:"1px solid "+G+"40",borderRadius:8,padding:14}} className="fu">
              <div style={{fontSize:9,color:G,marginBottom:12}}>SELECTED: {optAsset.sym} {optSelected.strike} STRIKE</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:16}}>
                {["call","put"].map(function(type){
                  var opt=optSelected[type],col=type==="call"?G:R;
                  return(
                    <div key={type} style={{background:S3,border:"1px solid "+col+"30",borderRadius:6,padding:12}}>
                      <div style={{color:col,fontWeight:800,fontSize:11,marginBottom:10}}>{type.toUpperCase()} OPTION</div>
                      {[
                        {l:"Premium",v:"$"+opt.price.toFixed(4),c:TX},
                        {l:"Delta",v:opt.delta.toFixed(4),c:Math.abs(opt.delta)>0.5?col:MT,desc:"Price sensitivity"},
                        {l:"Gamma",v:opt.gamma.toFixed(6),c:AM,desc:"Delta rate of change"},
                        {l:"Theta",v:opt.theta.toFixed(4)+" /day",c:R,desc:"Time decay daily"},
                        {l:"Vega",v:opt.vega.toFixed(4)+" /1%IV",c:CY,desc:"IV sensitivity"},
                        {l:"Implied Vol",v:(opt.iv*100).toFixed(1)+"%",c:PU},
                        {l:"Break-even",v:type==="call"?fpr(optSelected.strike+opt.price):fpr(optSelected.strike-opt.price),c:col},
                        {l:"1 Lot cost",v:"$"+fd(opt.price*optLotSize),c:col},
                      ].map(function(s,i){return <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid "+BD}}><span style={{color:MT,fontSize:9}}>{s.l}</span><span style={{color:s.c,fontWeight:600,fontSize:10}}>{s.v}</span></div>;})}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{marginTop:12,padding:"10px 14px",background:S2,border:"1px solid "+BD,borderRadius:7,fontSize:8.5,color:MT}}>
            Options pricing via Black-Scholes model. Greeks calculated analytically. OI and Volume are simulated. For real NSE F&O data, connect Zerodha Kite API or Angel One SmartAPI. Educational purposes only.
          </div>
        </div>
      )}

      {/* ====== CRISIS RADAR ====== */}
      {tab==="crisis"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1100,margin:"0 auto"}} className="fu">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
            <div>
              <div style={{color:TX,fontSize:13,fontWeight:700}}>FINANCIAL CRISIS RADAR</div>
              <div style={{color:MT,fontSize:9.5,marginTop:2}}>AI-powered macro risk scoring. Predicts crisis probability using 8 indicators.</div>
            </div>
            <button onClick={runCrisisPredictor} disabled={crisisLoading} style={{background:R+"12",border:"1px solid "+R+"60",color:R,padding:"10px 24px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:10.5,fontWeight:800,opacity:crisisLoading?0.5:1}}>{crisisLoading?"ANALYZING MACRO...":"RUN CRISIS SCAN"}</button>
          </div>

          {crisisLoading&&<div style={{textAlign:"center",padding:60}}><Spin size={32}/><div style={{color:MT,marginTop:16,fontSize:11}}>AI analyzing global macro risk indicators...</div></div>}

          {crisisResult&&!crisisLoading&&(
            <div>
              {/* Main risk gauge */}
              <div style={{background:S2,border:"2px solid "+crisisResult.col+"60",borderRadius:12,padding:24,marginBottom:16,textAlign:"center"}}>
                <div style={{fontSize:9,color:MT,letterSpacing:3,marginBottom:12}}>GLOBAL CRISIS RISK SCORE</div>
                <div style={{fontSize:72,fontWeight:900,color:crisisResult.col,lineHeight:1,textShadow:"0 0 40px "+crisisResult.col+"40"}}>{crisisResult.crisisScore||crisisResult.score}</div>
                <div style={{fontSize:16,fontWeight:700,color:crisisResult.col,marginTop:8,letterSpacing:4}}>{crisisResult.level}</div>
                {crisisResult.probability6m!=null&&<div style={{color:MT,fontSize:10.5,marginTop:10}}>{crisisResult.probability6m}% probability of significant crisis event in next 6 months</div>}
                <div style={{marginTop:14,maxWidth:600,margin:"14px auto 0"}}>
                  <div style={{background:BD,borderRadius:6,height:10,overflow:"hidden"}}>
                    <div style={{width:(crisisResult.crisisScore||crisisResult.score)+"%",height:"100%",background:"linear-gradient(90deg,"+G+","+AM+","+R+")",borderRadius:6,transition:"width 1.5s ease"}}/>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:8,color:MT,marginTop:4}}>
                    <span style={{color:G}}>LOW RISK</span><span style={{color:AM}}>ELEVATED</span><span style={{color:R}}>CRITICAL</span>
                  </div>
                </div>
                <div style={{color:MT,fontSize:9,marginTop:10}}>Last updated: {new Date(crisisResult.ts).toLocaleString()}</div>
              </div>

              <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16,marginBottom:16}}>
                {/* Indicator breakdown */}
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:14}}>
                  <div style={{fontSize:8.5,color:MT,marginBottom:12}}>MACRO INDICATOR SCORES</div>
                  {Object.entries(crisisResult.indicators||{}).map(function(entry){
                    var k=entry[0],v=entry[1];
                    var label={yieldCurveInversion:"Yield Curve Inversion",creditSpread:"Credit Spread",vixLevel:"VIX Volatility",usdStrength:"USD Strength",commodityStress:"Commodity Stress",btcDominance:"BTC Dominance Signal",fxVolatility:"FX Volatility",sentimentExtreme:"Sentiment Extreme"}[k]||k;
                    var col=v<35?G:v<55?LM:v<70?AM:R;
                    return(
                      <div key={k} style={{marginBottom:10}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                          <span style={{fontSize:9,color:MT}}>{label}</span>
                          <span style={{fontSize:9.5,fontWeight:700,color:col}}>{v}/100 {v<35?"LOW":v<55?"MOD":v<70?"ELEV":"HIGH"}</span>
                        </div>
                        <div style={{background:BD,borderRadius:2,height:4,overflow:"hidden"}}><div style={{width:v+"%",height:"100%",background:col,transition:"width 1s ease"}}/></div>
                      </div>
                    );
                  })}
                </div>

                {/* AI analysis */}
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {crisisResult.topRisks&&crisisResult.topRisks.length>0&&(
                    <div style={{background:R+"0d",border:"1px solid "+R+"30",borderRadius:8,padding:14}}>
                      <div style={{fontSize:8.5,color:R,marginBottom:8}}>TOP RISK FACTORS</div>
                      {crisisResult.topRisks.map(function(r,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:6}}><span style={{color:R,fontSize:8,marginTop:2}}>!</span><span style={{color:TX,fontSize:10.5,lineHeight:1.65}}>{r}</span></div>;})}
                    </div>
                  )}
                  {crisisResult.safehavens&&(
                    <div style={{background:G+"0d",border:"1px solid "+G+"30",borderRadius:8,padding:14}}>
                      <div style={{fontSize:8.5,color:G,marginBottom:8}}>SAFE HAVENS</div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{crisisResult.safehavens.map(function(s,i){return <Tag key={i} label={s.toUpperCase()} color={G}/>;})}</div>
                    </div>
                  )}
                  {crisisResult.triggerEvents&&(
                    <div style={{background:AM+"0d",border:"1px solid "+AM+"30",borderRadius:8,padding:14}}>
                      <div style={{fontSize:8.5,color:AM,marginBottom:8}}>POTENTIAL TRIGGER EVENTS</div>
                      {crisisResult.triggerEvents.map(function(t,i){return <div key={i} style={{display:"flex",gap:7,marginBottom:5}}><span style={{color:AM,fontSize:8,marginTop:2}}>*</span><span style={{color:TX,fontSize:10.5}}>{t}</span></div>;})}
                    </div>
                  )}
                </div>
              </div>

              {/* India + Crypto impact */}
              <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12,marginBottom:14}}>
                {crisisResult.indiaImpact&&(
                  <div style={{background:S2,border:"1px solid "+AM+"40",borderRadius:8,padding:14}}>
                    <div style={{fontSize:8.5,color:AM,marginBottom:8}}>INDIA MARKET IMPACT</div>
                    <p style={{color:TX,fontSize:11,lineHeight:1.8}}>{crisisResult.indiaImpact}</p>
                  </div>
                )}
                {crisisResult.cryptoImpact&&(
                  <div style={{background:S2,border:"1px solid "+G+"40",borderRadius:8,padding:14}}>
                    <div style={{fontSize:8.5,color:G,marginBottom:8}}>CRYPTO MARKET IMPACT</div>
                    <p style={{color:TX,fontSize:11,lineHeight:1.8}}>{crisisResult.cryptoImpact}</p>
                  </div>
                )}
              </div>

              {/* Recommendation */}
              {crisisResult.recommendation&&(
                <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16,marginBottom:12}}>
                  <div style={{fontSize:8.5,color:MT,marginBottom:8}}>RETAIL INVESTOR RECOMMENDATION</div>
                  <p style={{color:TX,fontSize:11.5,lineHeight:1.9}}>{crisisResult.recommendation}</p>
                  {crisisResult.historicalComparison&&<p style={{color:MT,fontSize:10,lineHeight:1.7,marginTop:10}}><b style={{color:CY}}>Historical parallel:</b> {crisisResult.historicalComparison}</p>}
                  {crisisResult.timeline&&<p style={{color:MT,fontSize:10,marginTop:8}}><b style={{color:AM}}>Timeline:</b> {crisisResult.timeline}</p>}
                </div>
              )}
              <div style={{fontSize:8.5,color:MT,textAlign:"center"}}>Educational macro analysis only. Not financial advice. Update regularly as conditions change.</div>
            </div>
          )}
          {!crisisResult&&!crisisLoading&&(
            <div style={{textAlign:"center",padding:60,color:MT}}>
              <div style={{fontSize:40,marginBottom:16}}>!</div>
              <div style={{fontSize:12,marginBottom:20}}>Click RUN CRISIS SCAN to analyze current macro risk</div>
              <div style={{fontSize:9.5,color:MT,maxWidth:500,margin:"0 auto",lineHeight:1.8}}>Analyzes yield curve, credit spreads, VIX, USD strength, commodities, BTC dominance, FX volatility, and sentiment extremes to calculate crisis probability.</div>
            </div>
          )}
        </div>
      )}

      {/* ====== TOOLS (Zerodha-style calculators) ====== */}
      {tab==="tools"&&(
        <div style={{padding:isMobile?12:18,maxWidth:1200,margin:"0 auto"}} className="fu">
          <div style={{color:TX,fontSize:13,fontWeight:700,marginBottom:4}}>TRADING TOOLS</div>
          <div style={{color:MT,fontSize:9.5,marginBottom:18}}>Margin calculator, P&L calculator, GTT orders, basket orders -- Zerodha Kite-style tools.</div>

          <div className="g1" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16,marginBottom:20}}>
            {/* Margin Calculator */}
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
              <div style={{color:AM,fontSize:11,fontWeight:700,marginBottom:14}}>MARGIN CALCULATOR</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {[
                  {l:"Instrument",el:<select value={marginAsset} onChange={function(e){setMarginAsset(e.target.value);}} style={{height:32,width:"100%"}}><optgroup label="Indian Indices">{INDIA_ASSETS.slice(0,4).map(function(a){return <option key={a.id} value={a.sym}>{a.sym}</option>;})}</optgroup><optgroup label="US Stocks">{US_STOCKS.slice(0,8).map(function(s){return <option key={s.id} value={s.sym}>{s.sym}</option>;})}</optgroup></select>},
                  {l:"Product Type",el:<select value={marginType} onChange={function(e){setMarginType(e.target.value);}} style={{height:32,width:"100%"}}><option value="FUTURES">Futures (MIS)</option><option value="OPTIONS">Options (MIS)</option><option value="CNC">Equity (CNC)</option><option value="NRML">Futures (NRML)</option></select>},
                  {l:"Price per unit",el:<input type="number" value={marginPrice} onChange={function(e){setMarginPrice(parseFloat(e.target.value)||0);}} style={{height:32,width:"100%"}}/>},
                  {l:"Number of lots",el:<input type="number" value={marginLots} min="1" onChange={function(e){setMarginLots(parseInt(e.target.value)||1);}} style={{height:32,width:"100%"}}/>},
                  {l:"Lot size",el:<input type="number" value={marginLotSize} onChange={function(e){setMarginLotSize(parseInt(e.target.value)||1);}} style={{height:32,width:"100%"}}/>},
                  {l:"Leverage",el:<select value={marginLeverage} onChange={function(e){setMarginLeverage(parseInt(e.target.value));}} style={{height:32,width:"100%"}}><option value={1}>1x (No leverage)</option><option value={2}>2x</option><option value={5}>5x (Intraday)</option><option value={10}>10x</option><option value={20}>20x</option></select>},
                ].map(function(f,i){return <div key={i}><div style={{fontSize:8,color:MT,marginBottom:4}}>{f.l}</div>{f.el}</div>;})}
              </div>
              {(function(){
                var m=calcMargin(marginPrice,marginLots*marginLotSize,marginLeverage,0.1);
                return(
                  <div style={{marginTop:14}}>
                    <div style={{background:S3,borderRadius:6,padding:12}}>
                      {[
                        {l:"Total Notional Value",v:"$"+fd(m.notional),c:TX},
                        {l:"Margin Required",v:"$"+fd(m.margin),c:AM},
                        {l:"Effective Leverage",v:m.leverage+"x",c:CY},
                        {l:"Exposure",v:"$"+fd(m.exposure),c:B},
                        {l:"Capital at Risk (1%)",v:"$"+fd(m.notional*0.01),c:R},
                      ].map(function(s,i){return <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid "+BD}}><span style={{fontSize:9.5,color:MT}}>{s.l}</span><span style={{fontSize:11,fontWeight:700,color:s.c}}>{s.v}</span></div>;})}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* P&L Calculator */}
            <div style={{background:S2,border:"1px solid "+BD,borderRadius:8,padding:16}}>
              <div style={{color:G,fontSize:11,fontWeight:700,marginBottom:14}}>P&L CALCULATOR</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {[
                  {l:"Direction",el:<div style={{display:"flex",gap:6}}>{["LONG","SHORT"].map(function(d){return <button key={d} onClick={function(){setPnlDir(d);}} style={{flex:1,height:32,border:"1px solid "+(pnlDir===d?(d==="LONG"?G:R):BD),background:pnlDir===d?(d==="LONG"?G+"18":R+"18"):"transparent",color:pnlDir===d?(d==="LONG"?G:R):MT,borderRadius:5,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:800}}>{d}</button>;})}</div>},
                  {l:"Entry Price",el:<input type="number" placeholder="e.g. 22500" value={pnlEntry} onChange={function(e){setPnlEntry(e.target.value);}} style={{height:32,width:"100%"}}/>},
                  {l:"Exit Price",el:<input type="number" placeholder="e.g. 22800" value={pnlExit} onChange={function(e){setPnlExit(e.target.value);}} style={{height:32,width:"100%"}}/>},
                  {l:"Number of Lots",el:<input type="number" value={pnlQty} min="1" onChange={function(e){setPnlQty(parseInt(e.target.value)||1);}} style={{height:32,width:"100%"}}/>},
                  {l:"Lot Size",el:<input type="number" value={pnlLotSize} onChange={function(e){setPnlLotSize(parseInt(e.target.value)||1);}} style={{height:32,width:"100%"}}/>},
                ].map(function(f,i){return <div key={i}><div style={{fontSize:8,color:MT,marginBottom:4}}>{f.l}</div>{f.el}</div>;})}
              </div>
              {pnlEntry&&pnlExit&&(function(){
                var r=calcPnL(parseFloat(pnlEntry),parseFloat(pnlExit),pnlQty,pnlLotSize,pnlDir);
                var win=r.pnl>0;