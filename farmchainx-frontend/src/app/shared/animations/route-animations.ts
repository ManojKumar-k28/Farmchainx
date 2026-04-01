import {
    trigger,
    transition,
    style,
    query,
    animate,
    group
} from '@angular/animations';

export const slideInAnimation = trigger('routeAnimations', [
    transition('* <=> *', [
        style({ position: 'relative', perspective: '1500px' }),
        query(':enter, :leave', [
            style({
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                transformStyle: 'preserve-3d'
            })
        ], { optional: true }),
        query(':enter', [
            style({ transform: 'translateZ(-200px) rotateY(15deg)', opacity: 0, filter: 'blur(10px)' })
        ], { optional: true }),
        group([
            query(':leave', [
                animate('700ms cubic-bezier(0.4, 0, 0.2, 1)',
                    style({ transform: 'translateZ(200px) rotateY(-15deg)', opacity: 0, filter: 'blur(20px)' }))
            ], { optional: true }),
            query(':enter', [
                animate('900ms 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                    style({ transform: 'translateZ(0) rotateY(0deg)', opacity: 1, filter: 'blur(0)' }))
            ], { optional: true })
        ])
    ])
]);
