import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule, Location } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SimpleAIService } from '../../core/services/simple-ai.service';

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './ai-assistant.component.html',
  styleUrls: ['./ai-assistant.component.css']
})
export class AIAssistantComponent {
  cropForm: FormGroup;
  response: any = null;
  loading = false;
  error = '';

  // Structured AI data for consumer display
  nutritionData: any = null;
  farmingData: any = null;
  consumerData: any = null;
  expertTips: string[] = [];

  exampleCrops = [
    { name: 'Wheat', emoji: '🌾' },
    { name: 'Rice', emoji: '🌾' },
    { name: 'Tomato', emoji: '🍅' },
    { name: 'Potato', emoji: '🥔' },
    { name: 'Apple', emoji: '🍎' },
    { name: 'Banana', emoji: '🍌' },
    { name: 'Mango', emoji: '🥭' },
    { name: 'Spinach', emoji: '🥬' }
  ];

  constructor(
    private fb: FormBuilder,
    private aiService: SimpleAIService,
    private location: Location
  ) {
    this.cropForm = this.fb.group({
      cropName: ['', Validators.required]
    });
  }

  goBack(): void {
    this.location.back();
  }

  onSubmit(): void {
    if (this.cropForm.invalid || this.loading) return;

    const cropName = this.cropForm.get('cropName')?.value;
    this.getCropInfo(cropName);
  }

  getCropInfo(cropName: string): void {
    this.loading = true;
    this.error = '';
    this.response = null;
    this.nutritionData = null;
    this.farmingData = null;
    this.consumerData = null;
    this.expertTips = [];

    console.log('🚀 Requesting AI for:', cropName);

    this.aiService.getConsumerCropInfo(cropName).subscribe({
      next: (res) => {
        console.log('📦 AI Response:', res);
        this.response = res;

        if (res.data && Object.keys(res.data).length > 0) {
          this.parseResponseData(res.data);
        } else {
          this.error = res.message || 'AI could not generate insights. Please try again.';
        }

        this.cropForm.reset();
      },
      error: (err) => {
        console.error('💥 Error:', err);
        this.error = 'Failed to connect to AI service. Please check your connection and try again.';
      },
      complete: () => {
        this.loading = false;
        console.log('✅ Request completed');
      }
    });
  }

  selectExampleCrop(crop: string): void {
    this.cropForm.patchValue({ cropName: crop });
    this.getCropInfo(crop);
  }

  private parseResponseData(data: any): void {
    // Extract nutrition-related fields
    this.nutritionData = {
      calories: this.extract(data, 'CALORIES', 'ENERGY', 'KCAL'),
      vitamins: this.extract(data, 'VITAMINS', 'VITAMIN_CONTENT', 'MICRONUTRIENTS'),
      minerals: this.extract(data, 'MINERALS', 'MINERAL_CONTENT'),
      protein: this.extract(data, 'PROTEIN', 'PROTEINS'),
      fiber: this.extract(data, 'FIBER', 'DIETARY_FIBER'),
      carbohydrates: this.extract(data, 'CARBOHYDRATES', 'CARBS'),
      antioxidants: this.extract(data, 'ANTIOXIDANTS', 'PHYTONUTRIENTS'),
      water_content: this.extract(data, 'WATER_CONTENT', 'HYDRATION')
    };

    // Extract consumer benefits
    this.consumerData = {
      health_benefits: this.extract(data, 'HEALTH_BENEFITS', 'BENEFITS', 'WHY_TO_EAT'),
      consumer_benefits: this.extract(data, 'CONSUMER_BENEFITS', 'VALUE_ADD'),
      best_season: this.extract(data, 'SEASON', 'BEST_SEASON', 'AVAILABILITY'),
      shelf_life: this.extract(data, 'SHELF_LIFE', 'FRESHNESS_DURATION'),
      storage_tips: this.extract(data, 'STORAGE_TIPS', 'PRESERVATION'),
      uses: this.extract(data, 'USES', 'CULINARY_USES', 'COOKING_METHODS'),
      fun_fact: this.extract(data, 'FUN_FACT', 'TRIVIA', 'DID_YOU_KNOW'),
      market_price: this.extract(data, 'MARKET_PRICE', 'ESTIMATED_COST', 'PRICE')
    };

    // Extract farming/origin info
    this.farmingData = {
      type: this.extract(data, 'TYPE'),
      scientific_name: this.extract(data, 'SCIENTIFIC_NAME'),
      family: this.extract(data, 'FAMILY'),
      origin: this.extract(data, 'ORIGIN'),
      soil_type: this.extract(data, 'SOIL_TYPE'),
      season: this.extract(data, 'SEASON')
    };

    // Extract expert tips
    const tips = data['EXPERT_TIPS'] || data['expert_tips'] || data['BUYING_TIPS'] || data['buying_tips'];
    if (Array.isArray(tips)) {
      this.expertTips = tips;
    } else if (typeof tips === 'string' && tips.length > 0) {
      this.expertTips = [tips];
    }
  }

  /** Helper to extract a value from data using multiple possible key variations */
  private extract(data: any, ...keys: string[]): string {
    for (const key of keys) {
      const val = data[key] || data[key.toLowerCase()];
      if (val === undefined || val === null) continue;

      if (Array.isArray(val)) {
        return val.join(', ');
      }

      if (typeof val === 'object') {
        // If it's an object, join its values or keys into a readable string
        return Object.entries(val)
          .map(([k, v]) => (typeof v === 'string' || typeof v === 'number') ? `${k}: ${v}` : k)
          .join(', ');
      }

      const strVal = val.toString().trim();
      if (strVal.length > 0) {
        return strVal;
      }
    }
    return '';
  }
}