export const getAqiClassName = (aqi) => {

  if (aqi >= 0 && aqi < 36) {
    return "blue"
  } else if (aqi >= 36 && aqi < 76) {
    return "green"
  } else if (aqi >= 76 && aqi < 116) {
    return "yellow"
  } else if (aqi >=116 && aqi < 151) {
    return "orange" 
  } else if (aqi >=151 && aqi < 251) {
    return "red" 
  } else if (aqi >=251 && aqi < 351) {
    return "purple"
  } else {
    return "black"
  }
};

// 从 "12.3 µg/m³" / 12.3 / "unavailable" 中提取非负数字；失败返回 null。
export const parseSensorNumber = (value) => {
  const match = String(value == null ? '' : value).match(/-?\d+(?:\.\d+)?/);

  if (!match) {
    return null;
  }

  const number = Number(match[0]);

  return Number.isFinite(number) && number >= 0 ? number : null;
};

// PM2.5 浓度分级（µg/m³），区间连续无空洞，返回 CSS class 后缀。
export const getPm25ClassName = (pm25) => {
  const value = typeof pm25 === 'number' ? pm25 : parseSensorNumber(pm25);

  if (value === null || !Number.isFinite(value) || value < 0) {
    return 'pm25-unavailable';
  }

  if (value <= 35) {
    return 'pm25-green';
  } else if (value <= 75) {
    return 'pm25-yellow';
  } else if (value <= 115) {
    return 'pm25-orange';
  } else if (value <= 150) {
    return 'pm25-red';
  } else if (value <= 250) {
    return 'pm25-purple';
  }

  return 'pm25-maroon';
};

// https://dev.qweather.com/docs/resource/air-info/
export const getChinaAqiClassName = (aqi) => {
  
  if (aqi >= 0 && aqi <= 50) {
    return "green"
  } else if (aqi >= 51 && aqi <= 100) {
    return "yellow"
  } else if (aqi >= 101 && aqi <= 150) {
    return "orange"
  } else if (aqi >=151 && aqi <= 200) {
    return "red" 
  } else if (aqi >=201 && aqi <= 300) {
    return "purple" 
  } else if (aqi > 300) {
    return "maroon"
  }
};
