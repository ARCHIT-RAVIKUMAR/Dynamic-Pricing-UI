import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PricingService } from './services/pricing.service';
import { PricingSectionComponent } from './components/pricing-section/pricing-section.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, PricingSectionComponent],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
export class AppComponent implements OnInit {
  readonly svc = inject(PricingService);
  readonly saveToast = signal(false);

  ngOnInit() { this.svc.load(); }

  save() {
    this.svc.saveAll();
    this.saveToast.set(true);
    setTimeout(() => this.saveToast.set(false), 2500);
  }
}