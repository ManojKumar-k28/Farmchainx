import { Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from '../services/language.service';

@Pipe({
    name: 'translateCrop',
    standalone: true,
    pure: false // Necessary because language can change at runtime
})
export class CropTranslationPipe implements PipeTransform {
    constructor(private langService: LanguageService) { }

    transform(value: string): string {
        if (!value) return '';
        const nameLower = value.toLowerCase().trim();

        // Exact match in dictionary
        if (this.langService.translate(nameLower) !== nameLower) {
            return this.langService.translate(nameLower);
        }

        // Partial match for common keywords
        const commonCrops = [
            'tomato', 'potato', 'wheat', 'rice', 'onion', 'garlic', 'chilli', 'corn',
            'apple', 'banana', 'mango', 'coffee', 'spinach', 'saffron', 'bean', 'pea',
            'ginger', 'turmeric'
        ];

        for (const crop of commonCrops) {
            if (nameLower.includes(crop)) {
                return this.langService.translate(crop);
            }
        }

        return value;
    }
}
