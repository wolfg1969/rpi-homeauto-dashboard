export const GET_INDOOR_WEATHER = 'GET_INDOOR_WEATHER';
export const GET_INDOOR_PM25 = 'GET_INDOOR_PM25';

const apiURL = process.env.REACT_APP_HA_API_URL;
const haAPIAuthToken = process.env.REACT_APP_HA_API_TOKEN;

const temperatureEntityID = process.env.REACT_APP_HA_INDOOR_TEMPERATURE_ENTITY_ID;
const humidityEntityID = process.env.REACT_APP_HA_INDOOR_HUMIDITY_ENTITY_ID;
const pressureEntityID = process.env.REACT_APP_HA_INDOOR_PRESSURE_ENTITY_ID;

// 传感器列表来自 .env 的 JSON 数组，顺序即卡片内 2×2 网格顺序。
// 格式：[{"label": "客厅", "entity_id": "sensor.xxx"}, ...]
export const parsePm25Sensors = (raw) => {
  if (!raw) {
    return [];
  }

  let parsed;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .filter(item => (
      item &&
      typeof item.label === 'string' && item.label.trim() &&
      typeof item.entity_id === 'string' && item.entity_id.trim()
    ))
    .map((item, index) => ({
      key: `pm25-${index}`,
      label: item.label.trim(),
      entityID: item.entity_id.trim(),
    }));
};

export const pm25Sensors = parsePm25Sensors(process.env.REACT_APP_HA_INDOOR_PM25_SENSORS);

// 只把已配置的实体嵌入 Jinja，未配置的房间由 JS 侧补空值。
const pm25TemplateRooms = pm25Sensors
  .filter(sensor => sensor.entityID)
  .map(sensor => (
    `{'key': ${JSON.stringify(sensor.key)}, 'entity': ${JSON.stringify(sensor.entityID)}}`
  ))
  .join(', ');

const indoorTemplate = `
  {% set data = {} %}
  {% set data = dict(data, **{'Temp': states('${temperatureEntityID}', rounded=True)}) %}
  {% set data = dict(data, **{'Humidity': states('${humidityEntityID}', rounded=True)}) %}
  {% set data = dict(data, **{'Barometer': states('${pressureEntityID}', rounded=True)}) %}
  {% set pm25 = namespace(rooms={}) %}
  {% for room in [${pm25TemplateRooms}] %}
    {% set roomState = states(room.entity) %}
    {% if roomState is not none and roomState not in ['unknown', 'unavailable', 'none', 'None'] %}
      {% set reading = {'Data': states(room.entity, rounded=True, with_unit=True), 'lastUpdate': as_local(states[room.entity].last_changed).strftime('%Y-%m-%d %H:%M:%S')} %}
    {% else %}
      {% set reading = {'Data': roomState if roomState is not none else 'unknown', 'lastUpdate': ''} %}
    {% endif %}
    {% set pm25.rooms = dict(pm25.rooms, **{room.key: reading}) %}
  {% endfor %}
  {% set data = dict(data, **{'pm25': pm25.rooms}) %}
  {% if states('${temperatureEntityID}') is not none and states('${temperatureEntityID}') not in ['unknown', 'unavailable', 'none', 'None'] %}
    {% set data = dict(data, **{'LastUpdate': as_local(states['${temperatureEntityID}'].last_changed).strftime('%Y-%m-%d %H:%M:%S')}) %}
  {% else %}
    {% set data = dict(data, **{'LastUpdate': ''}) %}
  {% endif %}
  {{data|tojson}}
`;

export const getIndoorWeather = () => {
  return dispatch => {

    // 室内天气与 4 个房间的 PM2.5 共用一次 template 渲染，同时更新两个数据域。
    return fetch(`${apiURL}/template`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${haAPIAuthToken}`,
        'Content-Type': 'application/json',
        'Origin': '*'
      },
      body: JSON.stringify({ template: indoorTemplate })
    }).then(
      results => results.json()
    ).then(
      data => {
        // 模板报错时 HA 返回 { message: ... }，不要覆盖已有数据。
        if (!data || typeof data !== 'object' || !('pm25' in data)) {
          return;
        }

        const { Temp, Humidity, HumidityStatus, Barometer, pm25, LastUpdate } = data;
        const pm25ByKey = pm25 || {};

        dispatch({
          type: GET_INDOOR_WEATHER,
          payload: {
            Temp,
            Humidity,
            HumidityStatus,
            Barometer,
            LastUpdate
          }
        });

        dispatch({
          type: GET_INDOOR_PM25,
          payload: {
            rooms: pm25Sensors.map(sensor => {
              const room = pm25ByKey[sensor.key] || {};

              return {
                key: sensor.key,
                Data: room.Data == null ? '' : room.Data,
                LastUpdate: room.lastUpdate || ''
              };
            })
          }
        });
      }
    )
  }
};
