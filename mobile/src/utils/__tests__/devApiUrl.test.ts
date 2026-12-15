import { devApiUrl } from '../devApiUrl';

describe('devApiUrl', () => {
  it('uses the Metro host IP with the backend port', () => {
    expect(devApiUrl('192.168.2.4:8081')).toBe('http://192.168.2.4:5000/api');
  });

  it('prefers an explicit override', () => {
    expect(devApiUrl('192.168.2.4:8081', 'http://10.0.0.5:5000/api')).toBe('http://10.0.0.5:5000/api');
  });

  it('falls back to localhost without a host', () => {
    expect(devApiUrl(undefined)).toBe('http://localhost:5000/api');
    expect(devApiUrl('')).toBe('http://localhost:5000/api');
  });
});
