import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { TripService, countNights } from './trip.service';
import { Activity, Flight, Hotel } from '../models/catalog.model';

const flight: Flight = {
  id: 1, airline: 'Tunisair', fromCity: 'Tunis', fromCode: 'TUN', toCity: 'Istanbul', toCode: 'IST',
  departureTime: '07:45', arrivalTime: '12:15', duration: '2h 30min', stops: 0, price: 600,
};

const hotel: Hotel = {
  id: 1, name: 'Seven Hills', city: 'Istanbul', country: 'Turquie', stars: 4, pricePerNight: 150,
  rating: 4.7, description: '', amenities: [], badge: null, imageUrl: '',
};

const activity: Activity = {
  id: 7, name: 'Croisière', city: 'Istanbul', country: 'Turquie', category: 'Nautique',
  duration: '2 heures', price: 180, rating: 4.8, description: '', imageUrl: '',
};

describe('TripService', () => {
  let service: TripService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TripService);
  });

  it('compte les nuits entre deux dates', () => {
    expect(countNights('2026-12-20', '2026-12-23')).toBe(3);
    expect(countNights('', '2026-12-23')).toBe(0);
  });

  it('calcule le total du voyage de Sarra (exemple de l’objectif 1)', () => {
    service.update({ startDate: '2026-12-20', endDate: '2026-12-23', travelers: 1, budget: 1500 });
    service.setFlight(flight);
    service.setHotel(hotel);
    service.addActivity(activity);

    // 600 (vol) + 150 × 3 nuits (hôtel) + 180 (activité)
    expect(service.total()).toBe(1230);
    expect(service.remaining()).toBe(270);
    expect(service.overBudget()).toBe(false);
  });

  it('multiplie par le nombre de voyageurs et compte 1 chambre pour 2', () => {
    service.update({ startDate: '2026-12-20', endDate: '2026-12-22', travelers: 3, budget: 1000 });
    service.setFlight(flight);
    service.setHotel(hotel);

    expect(service.flightCost()).toBe(1800);
    expect(service.hotelCost()).toBe(150 * 2 * 2);
    expect(service.overBudget()).toBe(true);
  });

  it("n'ajoute pas deux fois la même activité et remplit la destination", () => {
    service.addActivity(activity);
    service.addActivity(activity);
    expect(service.draft().activities.length).toBe(1);
    expect(service.draft().destination).toBe('Istanbul');
  });

  it('ramène les activités sur le dernier jour si le séjour raccourcit', () => {
    service.update({ startDate: '2026-12-20', endDate: '2026-12-25' });
    service.addActivity(activity, 5);
    service.update({ endDate: '2026-12-22' });
    expect(service.draft().activities[0].day).toBe(3);
  });
});
