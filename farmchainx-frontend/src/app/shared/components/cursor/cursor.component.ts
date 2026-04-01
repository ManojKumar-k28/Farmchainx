import { Component, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-custom-cursor',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="custom-cursor" [style.transform]="'translate(' + x() + 'px, ' + y() + 'px)'"></div>
    <div class="cursor-trail" [style.transform]="'translate(' + tx() + 'px, ' + ty() + 'px)'"></div>
  `,
    styles: [`
    :host { pointer-events: none; }
  `]
})
export class CursorComponent {
    x = signal(0);
    y = signal(0);
    tx = signal(0);
    ty = signal(0);

    @HostListener('window:mousemove', ['$event'])
    onMouseMove(e: MouseEvent) {
        this.x.set(e.clientX - 6);
        this.y.set(e.clientY - 6);

        // Trail with slight delay
        setTimeout(() => {
            this.tx.set(e.clientX - 20);
            this.ty.set(e.clientY - 20);
        }, 50);

        // Update global mouse vars for the hover glow effect
        document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
        document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);
    }
}
