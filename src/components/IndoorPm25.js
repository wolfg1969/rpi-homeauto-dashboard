import React, { Component } from 'react';

import PropTypes from 'prop-types';
import { getPm25ClassName, parseSensorNumber } from '../helper';

class IndoorPm25 extends Component {

  render() {
    const rooms = this.props.rooms || [];

    return (
      <div className="info-card aqi indoor-pm25 text-center">
        <h6>室内空气质量<span className="pm25-unit">µg/m³</span></h6>
        {
          rooms.length === 0 ? (
            <div className="pm25-empty">未配置 PM2.5 传感器</div>
          ) : (
            <div className="pm25-grid">
              {
                rooms.map(room => {
                  const value = parseSensorNumber(room.Data);
                  const unavailable = value === null;
                  const status = room.isStale ? (unavailable ? '暂无数据' : '离线') : '';

                  return (
                    <div
                      className="pm25-cell"
                      key={room.key}
                      title={room.isStale && room.LastUpdate ? `上次更新：${room.LastUpdate}` : undefined}
                    >
                      <div className="pm25-room">
                        {room.label}
                        {status ? <span className="pm25-status">{status}</span> : null}
                      </div>
                      <div className={`pm25-value ${getPm25ClassName(value)}`}>
                        {unavailable ? '—' : value}
                      </div>
                    </div>
                  );
                })
              }
            </div>
          )
        }
      </div>
    );
  }
}

IndoorPm25.propTypes = {
  rooms: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    Data: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    LastUpdate: PropTypes.string,
    isStale: PropTypes.bool,
  })),
};

export default IndoorPm25;
