import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Particle {
    left: string;
    size: string;
    duration: string;
    delay: string;
}

@Component({
    selector: 'app-particles',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="particles-container">
      <div *ngFor="let p of particles()" 
           class="particle" 
           [style.left]="p.left"
           [style.width]="p.size"
           [style.height]="p.size"
           [style.animation-duration]="p.duration"
           [style.animation-delay]="p.delay">
      </div>
    </div>
  `
})
export class ParticlesComponent implements OnInit {
    particles = signal<Particle[]>([]);

    ngOnInit() {
        const pArr: Particle[] = [];
        for (let i = 0; i < 50; i++) {
            pArr.push({
                left: Math.random() * 100 + '%',
                size: (Math.random() * 4 + 2) + 'px',
                duration: (Math.random() * 5 + 5) + 's',
                delay: (Math.random() * 5) + 's'
            });
        }
        this.particles.set(pArr);
    }
}
