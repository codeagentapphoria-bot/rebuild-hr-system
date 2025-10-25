# Design System Documentation

## Overview

This document outlines the design system standards, component reusability guidelines, and industry-standard design patterns for creating a consistent, maintainable, and professional user interface across the entire payroll and attendance management system.

## Core Design Principles

### 1. Design Consistency
- **Unified Visual Language**: Single design system across all components
- **Consistent Spacing**: Standardized spacing scale (4px, 8px, 16px, 24px, 32px, 48px, 64px)
- **Typography Hierarchy**: Consistent font sizes, weights, and line heights
- **Color Palette**: Centralized color system with semantic meaning
- **Component Standards**: Reusable components with consistent behavior

### 2. Component Reusability
- **Atomic Design**: Atoms → Molecules → Organisms → Templates → Pages
- **DRY Principle**: Don't Repeat Yourself - avoid component duplication
- **Composition over Inheritance**: Build complex components from simple ones
- **Props Interface**: Consistent prop patterns across similar components
- **State Management**: Centralized state management for shared components

### 3. Accessibility Standards
- **WCAG 2.1 AA Compliance**: Meet accessibility standards
- **Keyboard Navigation**: Full keyboard accessibility
- **Screen Reader Support**: Proper ARIA labels and roles
- **Color Contrast**: Minimum 4.5:1 contrast ratio
- **Focus Management**: Clear focus indicators

## Design System Architecture

### 1. Design Tokens (Extracted from Legacy TITO HR System)
```typescript
// design-tokens/colors.ts - TITO HR Color Palette
export const colors = {
  // TITO HR Brand Colors (from legacy system)
  brand: {
    textPrimary: '#0F0F0F',      // Main font color
    textSecondary: '#6B7280',     // Secondary font color
    backgroundPrimary: '#FAF9EE', // Main background color
    backgroundSecondary: '#EEEEEE', // Secondary background color
    buttonPrimary: '#181C14',     // Primary button background
    buttonSecondary: '#F8FAFC',  // Secondary button background
  },
  
  // Semantic Colors (from legacy system)
  semantic: {
    success: '#10B981',    // Green for success states
    warning: '#F59E0B',    // Amber for warnings  
    error: '#EF4444',      // Red for errors
    info: '#3B82F6',       // Blue for information
    neutral: '#6B7280',    // Gray for neutral states
  },
  
  // Session Colors (from legacy system)
  session: {
    morningBlue: '#3B82F6',    // Morning session color
    afternoonBlue: '#3B82F6',  // Afternoon session color
    breakOrange: '#F97316',    // Break time color
  },
  
  // Extended Color Palette (for future use)
  extended: {
    primary: {
      50: '#f0f9ff',
      100: '#e0f2fe',
      200: '#bae6fd',
      300: '#7dd3fc',
      400: '#38bdf8',
      500: '#0ea5e9',
      600: '#0284c7',
      700: '#0369a1',
      800: '#075985',
      900: '#0c4a6e'
    },
    neutral: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827'
    }
  }
};

// design-tokens/spacing.ts
export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px'
};

// design-tokens/typography.ts - TITO HR Typography (from legacy system)
export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'], // From legacy
    mono: ['JetBrains Mono', 'monospace']
  },
  fontSize: {
    xs: '12px',
    sm: '14px',
    base: '16px',
    lg: '18px',
    xl: '20px',
    '2xl': '24px',
    '3xl': '30px',
    '4xl': '36px'
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75
  }
};
```

### 2. Component Library Structure
```
src/
├── components/
│   ├── atoms/                 # Basic building blocks
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.stories.tsx
│   │   │   ├── Button.test.tsx
│   │   │   └── index.ts
│   │   ├── Input/
│   │   ├── Label/
│   │   └── Icon/
│   ├── molecules/             # Simple component combinations
│   │   ├── SearchBox/
│   │   ├── FormField/
│   │   ├── Card/
│   │   └── Alert/
│   ├── organisms/             # Complex component combinations
│   │   ├── Header/
│   │   ├── Sidebar/
│   │   ├── DataTable/
│   │   └── Modal/
│   └── templates/             # Page layouts
│       ├── DashboardLayout/
│       ├── AuthLayout/
│       └── AdminLayout/
```

## Reusable Components

### 1. Button Component (Extracted from Legacy TITO HR System)
```typescript
// components/atoms/Button/Button.tsx - TITO HR Button Design
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
  onClick?: (e?: React.FormEvent) => void;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  children,
  onClick,
  type = 'button',
  className = '',
  icon,
  iconPosition = 'left'
}) => {
  const baseClasses = 'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  // TITO HR Button Variants (from legacy system)
  const variantClasses = {
    primary: 'bg-button-primary text-white hover:bg-button-primary/90 focus:ring-button-primary',
    secondary: 'bg-button-secondary text-text-primary border border-gray-200 hover:bg-gray-50 focus:ring-button-primary',
    outline: 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-button-primary',
    ghost: 'text-gray-700 hover:bg-gray-100 focus:ring-button-primary',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    success: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
  };

  // TITO HR Button Sizes (from legacy system)
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const classes = cn(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    className
  );

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <LoadingSpinner size="sm" className="mr-2" />
      ) : (
        icon && iconPosition === 'left' && <span className="mr-2">{icon}</span>
      )}
      {children}
      {!loading && icon && iconPosition === 'right' && <span className="ml-2">{icon}</span>}
    </button>
  );
};

// Usage Examples (TITO HR Style)
<Button variant="primary" size="md">
  Add Employee
</Button>

<Button variant="secondary" size="sm" icon={<PlusIcon />}>
  Create Department
</Button>

<Button variant="danger" size="lg" loading={isDeleting}>
  Delete Employee
</Button>
```

### 2. Modal Component (Universal)
```typescript
// components/organisms/Modal/Modal.tsx
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnOverlayClick = true,
  className = ''
}) => {
  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={closeOnOverlayClick ? onClose : undefined}
      />
      
      {/* Modal Content */}
      <div className={`
        relative bg-white rounded-lg shadow-xl w-full mx-4
        ${sizeClasses[size]} ${className}
      `}>
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between p-6 border-b">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close modal"
              >
                <XIcon className="w-6 h-6" />
              </button>
            )}
          </div>
        )}
        
        {/* Content */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

// Usage Examples
// Employee Details Modal
<Modal
  isOpen={isEmployeeModalOpen}
  onClose={() => setIsEmployeeModalOpen(false)}
  title="Employee Details"
  size="lg"
>
  <EmployeeDetails employee={selectedEmployee} />
</Modal>

// Confirmation Modal
<Modal
  isOpen={isDeleteModalOpen}
  onClose={() => setIsDeleteModalOpen(false)}
  title="Confirm Delete"
  size="sm"
>
  <DeleteConfirmation onConfirm={handleDelete} />
</Modal>
```

### 2. Data Table Component (Universal)
```typescript
// components/organisms/DataTable/DataTable.tsx
interface Column<T> {
  key: keyof T;
  title: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  pagination?: {
    current: number;
    total: number;
    pageSize: number;
    onChange: (page: number) => void;
  };
  onSort?: (column: keyof T, direction: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  className?: string;
}

export const DataTable = <T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  pagination,
  onSort,
  onRowClick,
  className = ''
}: DataTableProps<T>) => {
  const [sortColumn, setSortColumn] = useState<keyof T | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (column: keyof T) => {
    if (!onSort) return;
    
    const newDirection = 
      sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
    
    setSortColumn(column);
    setSortDirection(newDirection);
    onSort(column, newDirection);
  };

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={`
                    px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider
                    ${column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''}
                  `}
                  onClick={column.sortable ? () => handleSort(column.key) : undefined}
                  style={{ width: column.width }}
                >
                  <div className="flex items-center space-x-1">
                    <span>{column.title}</span>
                    {column.sortable && sortColumn === column.key && (
                      <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-4 text-center">
                  <div className="flex justify-center">
                    <Spinner size="md" />
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={index}
                  className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column) => (
                    <td key={String(column.key)} className="px-6 py-4 whitespace-nowrap">
                      {column.render 
                        ? column.render(row[column.key], row)
                        : row[column.key]
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      {pagination && (
        <div className="px-6 py-3 border-t border-gray-200">
          <Pagination {...pagination} />
        </div>
      )}
    </div>
  );
};

// Usage Examples
// Employee Table
<DataTable
  data={employees}
  columns={employeeColumns}
  loading={isLoading}
  pagination={{
    current: currentPage,
    total: totalPages,
    pageSize: 10,
    onChange: setCurrentPage
  }}
  onRowClick={(employee) => setSelectedEmployee(employee)}
/>

// Attendance Table
<DataTable
  data={attendanceRecords}
  columns={attendanceColumns}
  onSort={handleSort}
/>
```

### 3. Form Components (Reusable)
```typescript
// components/molecules/FormField/FormField.tsx
interface FormFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'select';
  value: any;
  onChange: (value: any) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  disabled?: boolean;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  required = false,
  placeholder,
  options,
  disabled = false,
  className = ''
}) => {
  const renderInput = () => {
    switch (type) {
      case 'select':
        return (
          <select
            name={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={`
              block w-full px-3 py-2 border rounded-md shadow-sm
              ${error ? 'border-red-300' : 'border-gray-300'}
              ${disabled ? 'bg-gray-100' : 'bg-white'}
              focus:outline-none focus:ring-2 focus:ring-blue-500
            `}
          >
            <option value="">Select {label}</option>
            {options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
      
      default:
        return (
          <input
            type={type}
            name={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            className={`
              block w-full px-3 py-2 border rounded-md shadow-sm
              ${error ? 'border-red-300' : 'border-gray-300'}
              ${disabled ? 'bg-gray-100' : 'bg-white'}
              focus:outline-none focus:ring-2 focus:ring-blue-500
            `}
          />
        );
    }
  };

  return (
    <div className={`space-y-1 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {renderInput()}
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

// Usage Examples
<FormField
  label="Employee Name"
  name="fullName"
  type="text"
  value={formData.fullName}
  onChange={(value) => setFormData({ ...formData, fullName: value })}
  error={errors.fullName}
  required
/>

<FormField
  label="Department"
  name="department"
  type="select"
  value={formData.department}
  onChange={(value) => setFormData({ ...formData, department: value })}
  options={departmentOptions}
  required
/>
```

### 4. Alert/Notification System (Universal)
```typescript
// components/molecules/Alert/Alert.tsx
interface AlertProps {
  type: 'success' | 'warning' | 'error' | 'info';
  title?: string;
  message: string;
  onClose?: () => void;
  autoClose?: boolean;
  duration?: number;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  type,
  title,
  message,
  onClose,
  autoClose = false,
  duration = 5000,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose?.();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [autoClose, duration, onClose]);

  const typeStyles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  };

  const icons = {
    success: CheckCircleIcon,
    warning: ExclamationTriangleIcon,
    error: XCircleIcon,
    info: InformationCircleIcon
  };

  const Icon = icons[type];

  if (!isVisible) return null;

  return (
    <div className={`
      border rounded-md p-4 ${typeStyles[type]} ${className}
    `}>
      <div className="flex">
        <div className="flex-shrink-0">
          <Icon className="h-5 w-5" />
        </div>
        <div className="ml-3">
          {title && (
            <h3 className="text-sm font-medium">{title}</h3>
          )}
          <div className="text-sm">
            {message}
          </div>
        </div>
        {onClose && (
          <div className="ml-auto pl-3">
            <button
              onClick={onClose}
              className="inline-flex rounded-md p-1.5 hover:bg-opacity-20"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Usage Examples
<Alert
  type="success"
  title="Success"
  message="Employee created successfully"
  onClose={() => setShowAlert(false)}
/>

<Alert
  type="error"
  message="Failed to save attendance record"
  autoClose
  duration={3000}
/>
```

## Layout Components

### 1. Dashboard Layout (Reusable)
```typescript
// components/templates/DashboardLayout/DashboardLayout.tsx
interface DashboardLayoutProps {
  children: React.ReactNode;
  user: User;
  currentPage?: string;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  user,
  currentPage
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        currentPage={currentPage}
      />
      
      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Header */}
        <Header
          user={user}
          onMenuClick={() => setSidebarOpen(true)}
        />
        
        {/* Page Content */}
        <main className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
```

### 2. Page Header Component (Universal)
```typescript
// components/molecules/PageHeader/PageHeader.tsx
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  actions,
  breadcrumbs,
  className = ''
}) => {
  return (
    <div className={`mb-6 ${className}`}>
      {/* Breadcrumbs */}
      {breadcrumbs && (
        <nav className="flex mb-4" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2">
            {breadcrumbs.map((crumb, index) => (
              <li key={index} className="flex items-center">
                {index > 0 && (
                  <ChevronRightIcon className="h-4 w-4 text-gray-400 mx-2" />
                )}
                {crumb.href ? (
                  <Link
                    to={crumb.href}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-sm text-gray-900">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      
      {/* Title and Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex items-center space-x-3">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

// Usage Examples
<PageHeader
  title="Employee Management"
  subtitle="Manage employee information and settings"
  breadcrumbs={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Employees' }
  ]}
  actions={
    <Button onClick={handleAddEmployee}>
      Add Employee
    </Button>
  }
/>
```

## Design System Implementation

### 1. CSS Utility Classes (Extracted from Legacy TITO HR System)
```css
/* Global Styles - TITO HR Design System */
@layer base {
  html {
    font-family: Inter, system-ui, Avenir, Helvetica, Arial, sans-serif;
  }
  
  body {
    @apply bg-background-primary text-text-primary;
  }
}

@layer components {
  /* TITO HR Button Classes */
  .btn-primary {
    @apply bg-button-primary hover:bg-button-primary/90 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200;
  }
  
  .btn-secondary {
    @apply bg-button-secondary text-button-primary border border-button-primary hover:bg-gray-50 font-medium py-2 px-4 rounded-lg transition-colors duration-200;
  }
  
  /* TITO HR Card Classes */
  .card {
    @apply bg-white rounded-lg shadow-sm border border-gray-200 p-6;
  }
  
  /* TITO HR Input Classes */
  .input-field {
    @apply block w-full rounded-md border-gray-300 shadow-sm focus:border-button-primary focus:ring-button-primary sm:text-sm;
  }
  
  /* TITO HR Layout Classes */
  .page-container {
    @apply max-w-7xl mx-auto px-4 sm:px-6 lg:px-8;
  }
  
  .section-header {
    @apply mb-6 flex items-center justify-between;
  }
  
  .section-title {
    @apply text-2xl font-bold text-text-primary;
  }
  
  .section-subtitle {
    @apply mt-1 text-sm text-text-secondary;
  }
}
```

### 2. Tailwind Configuration (TITO HR Colors)
```javascript
// tailwind.config.js - TITO HR Color System
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // TITO HR Custom Color Palette (from legacy)
        'text-primary': '#0F0F0F',
        'text-secondary': '#6B7280',
        'background-primary': '#FAF9EE',
        'background-secondary': '#EEEEEE',
        'button-primary': '#181C14',
        'button-secondary': '#F8FAFC',
        
        // Session Colors (from legacy)
        'session-morning': '#3B82F6',
        'session-afternoon': '#3B82F6',
        'session-break': '#F97316',
      }
    },
  },
  plugins: [],
}
```

### 3. Theme Provider
```typescript
// providers/ThemeProvider.tsx
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
};
```

### 2. Component Documentation
```typescript
// components/Button/Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Atoms/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'danger', 'ghost']
    },
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg']
    }
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: 'Button',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Button',
  },
};
```

## Best Practices

### 1. Component Composition
```typescript
// Good: Composable components
<Card>
  <Card.Header>
    <Card.Title>Employee Details</Card.Title>
    <Card.Actions>
      <Button variant="ghost" size="sm">Edit</Button>
    </Card.Actions>
  </Card.Header>
  <Card.Body>
    <EmployeeDetails employee={employee} />
  </Card.Body>
</Card>

// Bad: Monolithic components
<EmployeeDetailsCard 
  employee={employee}
  showEditButton={true}
  showDeleteButton={false}
  onEdit={handleEdit}
  onDelete={handleDelete}
/>
```

### 2. Props Interface Consistency
```typescript
// Consistent prop patterns
interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
}

interface ButtonProps extends BaseComponentProps {
  variant: 'primary' | 'secondary' | 'danger';
  size: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

interface InputProps extends BaseComponentProps {
  type: 'text' | 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}
```

### 3. State Management
```typescript
// Centralized state for shared components
interface AppState {
  modals: {
    employeeDetails: boolean;
    deleteConfirmation: boolean;
    settings: boolean;
  };
  notifications: Notification[];
  user: User | null;
}

// Context for global state
export const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);
```

This design system documentation provides a comprehensive foundation for building a consistent, maintainable, and professional user interface that follows industry standards and best practices!
