import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

import { CampusContactComponent } from '../../shared/ui/campus-contact/campus-contact.component';

@Component({
  selector: 'app-auth-layout',
  imports: [NgOptimizedImage, CampusContactComponent],
  templateUrl: './auth-layout.component.html',
})
export class AuthLayoutComponent {}
