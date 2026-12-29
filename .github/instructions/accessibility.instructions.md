# Accessibility (a11y) Guidelines — hxp-frontend-apps

These instructions apply to all Angular component development in this repository. Follow WCAG 2.1 AA guidelines.

## ESLint Rules (Automatically Enforced)

The following accessibility rules are enforced via `@angular-eslint/template`:

| Rule | Description |
|------|-------------|
| `alt-text` | Images must have `alt` attributes |
| `click-events-have-key-events` | `(click)` handlers require keyboard handlers |
| `elements-content` | Semantic elements need visible or screen reader content |
| `interactive-supports-focus` | Interactive elements must be keyboard focusable |
| `label-has-associated-control` | Form controls need associated labels |
| `mouse-events-have-key-events` | Mouse events need keyboard equivalents |
| `no-autofocus` | Avoid unexpected focus shifts |
| `no-distracting-elements` | No `<marquee>` or `<blink>` |
| `no-positive-tabindex` | Never use `tabindex > 0` |
| `role-has-required-aria` | ARIA roles include required attributes |
| `table-scope` | Table headers have proper `scope` |
| `valid-aria` | ARIA attributes use valid values |

---

## Quick Reference

### §1. Interactive Elements MUST Be Keyboard Accessible

```html
<!-- ❌ REJECT: Click-only -->
<div (click)="action()">Do something</div>

<!-- ✅ APPROVE: Use native button -->
<button type="button" (click)="action()">Do something</button>

<!-- ✅ APPROVE: Custom interactive with full a11y -->
<div
    role="button"
    tabindex="0"
    (click)="action()"
    (keydown.enter)="action()"
    (keydown.space)="action()">
    Do something
</div>
```

### §2. Form Controls MUST Have Labels

```html
<!-- ❌ REJECT: No label -->
<input type="text" />

<!-- ✅ APPROVE: Explicit label -->
<label for="user-name">Name</label>
<input id="user-name" type="text" />

<!-- ✅ APPROVE: aria-label for icon-only inputs -->
<input type="search" aria-label="Search users" />

<!-- ✅ APPROVE: Material form field (auto-labels) -->
<mat-form-field>
    <mat-label>Name</mat-label>
    <input matInput />
</mat-form-field>
```

### §3. Images MUST Have Alt Text

```html
<!-- ❌ REJECT: Missing alt -->
<img src="logo.png" />

<!-- ✅ APPROVE: Meaningful alt -->
<img src="logo.png" alt="Alfresco company logo" />

<!-- ✅ APPROVE: Decorative image -->
<img src="decorative-border.png" alt="" role="presentation" />
```

### §4. Icon Buttons MUST Have Accessible Names

```html
<!-- ❌ REJECT: No accessible name -->
<button mat-icon-button>
    <mat-icon svgIcon="trash" />
</button>

<!-- ✅ APPROVE: aria-label provides name -->
<button mat-icon-button aria-label="Delete document">
    <mat-icon svgIcon="trash" />
</button>

<!-- ✅ APPROVE: Visible text + icon -->
<button mat-button>
    <mat-icon svgIcon="trash" />
    Delete
</button>
```

### §5. Dynamic Content MUST Be Announced

```html
<!-- ❌ REJECT: Screen readers won't announce updates -->
<div>{{ errorMessage }}</div>

<!-- ✅ APPROVE: aria-live announces changes -->
<div aria-live="polite">{{ errorMessage }}</div>

<!-- ✅ APPROVE: For important updates -->
<div role="alert">{{ criticalError }}</div>
```

### §6. NEVER Use Positive tabindex

```html
<!-- ❌ REJECT: Disrupts natural focus order -->
<button tabindex="5">Submit</button>

<!-- ✅ APPROVE: Natural order or 0 -->
<button tabindex="0">Submit</button>
```

---

## Unit Testing with axe-core

Use the `a11yReport` utility for component accessibility audits:

```typescript
import { a11yReport } from '@hxp/workspace-hxp/shared/testing';

describe('MyComponent', () => {
    it('should pass accessibility audit', async () => {
        const fixture = TestBed.createComponent(MyComponent);
        fixture.detectChanges();
        
        const report = await a11yReport('.my-component');
        expect(report?.violations).toEqual([]);
    });
});
```

---

## E2E Testing with Playwright

For pages with complex interactions, add accessibility checks:

```typescript
import AxeBuilder from '@axe-core/playwright';

await test.step('Verify accessibility compliance', async () => {
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
    expect(results.violations).toEqual([]);
});
```

---

## Focus Management Guidelines

### Dialogs
- Focus should move to dialog when opened
- Focus should be trapped inside dialog
- Focus should return to trigger element when closed

### Dynamic Content
- When content is added/removed, manage focus appropriately
- Use `cdkTrapFocus` for focus trapping
- Use `FocusMonitor` from `@angular/cdk/a11y`

```typescript
import { FocusMonitor } from '@angular/cdk/a11y';

constructor(private focusMonitor: FocusMonitor) {}

openDialog() {
    // Focus will be managed by cdkTrapFocus in template
}

onDialogClose() {
    this.focusMonitor.focusVia(this.triggerElement, 'program');
}
```

---

## Color & Contrast

- **Contrast ratio**: Minimum 4.5:1 for normal text, 3:1 for large text
- **Color independence**: Never use color as the only way to convey information
- **Focus indicators**: Always visible (minimum 3:1 contrast against background)

```scss
// ❌ REJECT: Color-only indication
.error { color: red; }

// ✅ APPROVE: Color + icon/text
.error {
    color: var(--error-color);
    &::before {
        content: '⚠ ';
    }
}
```

---

## Resources

- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [Angular CDK Accessibility](https://material.angular.io/cdk/a11y/overview)
- [axe-core Rules](https://dequeuniversity.com/rules/axe/)
- [Angular ESLint Accessibility Rules](https://github.com/angular-eslint/angular-eslint/blob/main/packages/eslint-plugin-template/docs/rules/accessibility)

