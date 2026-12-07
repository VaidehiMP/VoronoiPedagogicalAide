import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverviewAlgoComponent } from './overview-algo.component';

describe('OverviewAlgoComponent', () => {
  let component: OverviewAlgoComponent;
  let fixture: ComponentFixture<OverviewAlgoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverviewAlgoComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OverviewAlgoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
