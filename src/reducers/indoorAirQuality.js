import { GET_INDOOR_PM25, pm25Sensors } from '../actions/indoorWeather';
import { parseSensorNumber } from '../helper';

const createRoom = sensor => ({
  key: sensor.key,
  label: sensor.label,
  Data: '',
  LastUpdate: '',
  isStale: false,
  lastValidData: '',
  lastValidLastUpdate: '',
});

const defaultState = {
  rooms: pm25Sensors.map(createRoom),
};

// HA 返回 "unavailable"（或 "unknown"）表示传感器离线；有效读数以数字开头。
const isUnavailable = (value) => parseSensorNumber(value) === null;

export default function reducer(state = defaultState, action) {

  switch (action.type) {
    case GET_INDOOR_PM25: {
      const incomingRooms = {};

      (action.payload.rooms || []).forEach(room => {
        incomingRooms[room.key] = room;
      });

      const rooms = state.rooms.map(previous => {
        const room = incomingRooms[previous.key] || {};
        const data = room.Data == null ? '' : room.Data;
        const lastUpdate = room.LastUpdate || '';

        if (isUnavailable(data)) {
          // 只影响该房间：保留上次有效读数并标记 stale。
          return Object.assign({}, previous, {
            Data: previous.lastValidData,
            LastUpdate: previous.lastValidLastUpdate,
            isStale: true,
          });
        }

        return Object.assign({}, previous, {
          Data: data,
          LastUpdate: lastUpdate,
          isStale: false,
          lastValidData: data,
          lastValidLastUpdate: lastUpdate,
        });
      });

      return Object.assign({}, state, { rooms });
    }
    default:
      return state;
  }
};
