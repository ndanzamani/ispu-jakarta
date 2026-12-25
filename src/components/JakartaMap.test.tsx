import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { W1Station } from '../types/ispu';
import { JakartaMap } from './JakartaMap';

const mockRemove = vi.fn();

vi.mock('leaflet', () => {
  const layerMock = {
    addTo: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    setStyle: vi.fn().mockReturnThis(),
  };
  return {
    default: {
      map: vi.fn(() => ({
        setView: vi.fn().mockReturnThis(),
        fitBounds: vi.fn().mockReturnThis(),
        remove: mockRemove,
      })),
      latLngBounds: vi.fn(() => ({})),
      tileLayer: vi.fn(() => ({
        addTo: vi.fn().mockReturnThis(),
      })),
      circleMarker: vi.fn(() => layerMock),
    },
  };
});

const stations: W1Station[] = [
  {
    kode: 'DKI1',
    nama: 'DKI1 Bundaran HI',
    lat: -6.1944,
    lng: 106.8229,
    cluster: 'C1',
    means_raw: { PM10: 48.25, 'PM2.5': 72.36, SO2: 25.99, CO: 18.41, O3: 19, NO2: 34.07 },
    means_norm: { PM10: 0.48, 'PM2.5': 0.55, SO2: 0, CO: 1, O3: 0.04, NO2: 0.66 },
    categories: { baik: 107, sedang: 547, tidak_sehat: 45, sangat_tidak_sehat: 0, total: 699, pct_baik: 15.31, pct_sedang: 78.25, pct_tidak_sehat_plus: 6.44 },
  },
  {
    kode: 'DKI2',
    nama: 'DKI2 Kelapa Gading',
    lat: -6.1536,
    lng: 106.9107,
    cluster: 'C2',
    means_raw: { PM10: 52.32, 'PM2.5': 72.44, SO2: 46.52, CO: 13.91, O3: 20.3, NO2: 21.52 },
    means_norm: { PM10: 0.7, 'PM2.5': 0.55, SO2: 0.93, CO: 0.28, O3: 0.1, NO2: 0.18 },
    categories: { baik: 80, sedang: 548, tidak_sehat: 69, sangat_tidak_sehat: 0, total: 697, pct_baik: 11.48, pct_sedang: 78.62, pct_tidak_sehat_plus: 9.9 },
  },
  {
    kode: 'DKI5',
    nama: 'DKI5 Kebon Jeruk',
    lat: -6.2074,
    lng: 106.7531,
    cluster: 'C3',
    means_raw: { PM10: 39.66, 'PM2.5': 76.38, SO2: 28.18, CO: 14.62, O3: 39.49, NO2: 20.57 },
    means_norm: { PM10: 0, 'PM2.5': 1, SO2: 0.1, CO: 0.39, O3: 1, NO2: 0.14 },
    categories: { baik: 112, sedang: 472, tidak_sehat: 114, sangat_tidak_sehat: 0, total: 698, pct_baik: 16.05, pct_sedang: 67.62, pct_tidak_sehat_plus: 16.33 },
  },
];

describe('JakartaMap', () => {
  it('renders explicit C2 legend label and handles station selection + unmount cleanup', () => {
    const onSelect = vi.fn();
    const { unmount } = render(
      <JakartaMap stations={stations} selectedStation="DKI5" onSelectStation={onSelect} />,
    );

    expect(screen.getByText(/C2 — Sedang \/ Dominan Gas \(SO2 & NO2\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /DKI2/i }));
    expect(onSelect).toHaveBeenCalledWith('DKI2');

    unmount();
    expect(mockRemove).toHaveBeenCalled();
  });
});
