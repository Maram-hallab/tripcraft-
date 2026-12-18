import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { PageHero } from './page-hero';

describe('PageHero', () => {
  let component: PageHero;
  let fixture: ComponentFixture<PageHero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHero],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PageHero);
    fixture.componentRef.setInput('heading', 'Titre');
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
