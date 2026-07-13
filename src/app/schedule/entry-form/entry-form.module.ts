import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { EntryFormModalComponent } from './entry-form-modal.component';
import { EntryFormComponent } from './entry-form.component';

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, IonicModule],
  declarations: [EntryFormComponent, EntryFormModalComponent],
  exports: [EntryFormComponent, EntryFormModalComponent],
})
export class EntryFormModule {}
