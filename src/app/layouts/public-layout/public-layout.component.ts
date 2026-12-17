import { Component } from '@angular/core';
import { UiBrandComponent } from '../../shared/ui/brand/ui-brand.component';
import { CampusContactComponent } from '../../shared/ui/campus-contact/campus-contact.component';

@Component({
  selector: 'app-public-layout',
  imports: [UiBrandComponent, CampusContactComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.css',
})
export class PublicLayoutComponent {}
