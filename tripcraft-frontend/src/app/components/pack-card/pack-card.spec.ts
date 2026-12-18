import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { PackCard } from './pack-card';

describe('PackCard', () => {
  let component: PackCard;
  let fixture: ComponentFixture<PackCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PackCard],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PackCard);
    fixture.componentRef.setInput('pack', { id: 1, name: 'Pack', destination: 'Djerba', durationDays: 3, nights: 2, price: 690, category: 'Plage', rating: 4.9, description: '', includes: [], imageUrl: '', badge: null, featured: true });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
