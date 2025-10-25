/**
 * API Endpoints Testing Script
 * 
 * This script tests all API endpoints to ensure they are working correctly.
 */

import axios from 'axios';
import { config } from '../config/environment';

const BASE_URL = `http://localhost:${config.server.port}`;

interface TestResult {
  endpoint: string;
  method: string;
  status: 'PASS' | 'FAIL';
  statusCode?: number;
  responseTime?: number;
  error?: string;
}

class APITester {
  private results: TestResult[] = [];
  private authToken: string = '';

  /**
   * Run all API tests
   */
  async runAllTests(): Promise<void> {
    console.log('🚀 Starting API Endpoints Testing...\n');

    try {
      // Test authentication first
      await this.testAuthentication();
      
      // Test all endpoint categories
      await this.testHealthEndpoints();
      await this.testAuthEndpoints();
      await this.testDepartmentEndpoints();
      await this.testEmployeeEndpoints();
      await this.testAttendanceEndpoints();
      await this.testLeaveEndpoints();
      await this.testPayrollEndpoints();
      await this.testBenefitsEndpoints();
      await this.testDeductionsEndpoints();
      
      // Generate report
      this.generateReport();
      
    } catch (error) {
      console.error('❌ Test execution failed:', error);
    }
  }

  /**
   * Test authentication endpoints
   */
  private async testAuthentication(): Promise<void> {
    console.log('🔐 Testing Authentication...');
    
    try {
      // Test login
      const loginResponse = await this.makeRequest('POST', '/api/auth/login', {
        email: 'hr@company.com',
        password: '12345678'
      });
      
      if (loginResponse.status === 200 && loginResponse.data.success) {
        this.authToken = loginResponse.data.data.token;
        console.log('✅ Login successful');
      } else {
        console.log('❌ Login failed');
      }
      
    } catch (error) {
      console.log('❌ Authentication test failed:', error);
    }
  }

  /**
   * Test health endpoints
   */
  private async testHealthEndpoints(): Promise<void> {
    console.log('\n🏥 Testing Health Endpoints...');
    
    await this.testEndpoint('GET', '/health');
    await this.testEndpoint('GET', '/api/auth/health');
  }

  /**
   * Test authentication endpoints
   */
  private async testAuthEndpoints(): Promise<void> {
    console.log('\n🔐 Testing Auth Endpoints...');
    
    await this.testEndpoint('POST', '/api/auth/login', {
      email: 'hr@company.com',
      password: '12345678'
    });
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/auth/profile', null, this.authToken);
      await this.testEndpoint('POST', '/api/auth/logout', null, this.authToken);
    }
  }

  /**
   * Test department endpoints
   */
  private async testDepartmentEndpoints(): Promise<void> {
    console.log('\n🏢 Testing Department Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/departments', null, this.authToken);
      await this.testEndpoint('GET', '/api/departments/without-heads', null, this.authToken);
    }
  }

  /**
   * Test employee endpoints
   */
  private async testEmployeeEndpoints(): Promise<void> {
    console.log('\n👥 Testing Employee Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/employees', null, this.authToken);
    }
  }

  /**
   * Test attendance endpoints
   */
  private async testAttendanceEndpoints(): Promise<void> {
    console.log('\n⏰ Testing Attendance Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/attendance/records', null, this.authToken);
      await this.testEndpoint('GET', '/api/attendance/summary/2025/1', null, this.authToken);
    }
  }

  /**
   * Test leave endpoints
   */
  private async testLeaveEndpoints(): Promise<void> {
    console.log('\n🏖️ Testing Leave Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/leave-requests/my', null, this.authToken);
      await this.testEndpoint('GET', '/api/leave-requests', null, this.authToken);
      await this.testEndpoint('GET', '/api/leave-types', null, this.authToken);
      await this.testEndpoint('GET', '/api/employee-leave-balances', null, this.authToken);
    }
  }

  /**
   * Test payroll endpoints
   */
  private async testPayrollEndpoints(): Promise<void> {
    console.log('\n💰 Testing Payroll Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/payroll/periods', null, this.authToken);
      await this.testEndpoint('GET', '/api/payroll/records', null, this.authToken);
    }
  }

  /**
   * Test benefits endpoints
   */
  private async testBenefitsEndpoints(): Promise<void> {
    console.log('\n🎁 Testing Benefits Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/benefit-categories', null, this.authToken);
      await this.testEndpoint('GET', '/api/benefit-types', null, this.authToken);
      await this.testEndpoint('GET', '/api/employee-benefits', null, this.authToken);
    }
  }

  /**
   * Test deductions endpoints
   */
  private async testDeductionsEndpoints(): Promise<void> {
    console.log('\n💸 Testing Deductions Endpoints...');
    
    if (this.authToken) {
      await this.testEndpoint('GET', '/api/deduction-categories', null, this.authToken);
      await this.testEndpoint('GET', '/api/deduction-types', null, this.authToken);
      await this.testEndpoint('GET', '/api/employee-deductions', null, this.authToken);
    }
  }

  /**
   * Test a single endpoint
   */
  private async testEndpoint(method: string, endpoint: string, data?: any, token?: string): Promise<void> {
    const startTime = Date.now();
    
    try {
      const response = await this.makeRequest(method, endpoint, data, token);
      const responseTime = Date.now() - startTime;
      
      this.results.push({
        endpoint,
        method,
        status: 'PASS',
        statusCode: response.status,
        responseTime
      });
      
      console.log(`✅ ${method} ${endpoint} - ${response.status} (${responseTime}ms)`);
      
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      
      this.results.push({
        endpoint,
        method,
        status: 'FAIL',
        statusCode: error.response?.status || 0,
        responseTime,
        error: error.message
      });
      
      console.log(`❌ ${method} ${endpoint} - ${error.response?.status || 'ERROR'} (${responseTime}ms) - ${error.message}`);
    }
  }

  /**
   * Make HTTP request
   */
  private async makeRequest(method: string, endpoint: string, data?: any, token?: string): Promise<any> {
    const headers: any = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers,
      data,
      timeout: 10000
    };
    
    return await axios(config);
  }

  /**
   * Generate test report
   */
  private generateReport(): void {
    console.log('\n📊 API Testing Report');
    console.log('='.repeat(50));
    
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.status === 'PASS').length;
    const failedTests = this.results.filter(r => r.status === 'FAIL').length;
    
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
    console.log(`Failed: ${failedTests} (${((failedTests / totalTests) * 100).toFixed(1)}%)`);
    
    if (failedTests > 0) {
      console.log('\n❌ Failed Tests:');
      this.results
        .filter(r => r.status === 'FAIL')
        .forEach(r => {
          console.log(`  - ${r.method} ${r.endpoint}: ${r.error}`);
        });
    }
    
    const avgResponseTime = this.results.reduce((sum, r) => sum + (r.responseTime || 0), 0) / totalTests;
    console.log(`\nAverage Response Time: ${avgResponseTime.toFixed(2)}ms`);
    
    console.log('\n🎯 API Documentation:');
    console.log(`  - Swagger UI: ${BASE_URL}/api-docs`);
    console.log(`  - OpenAPI Spec: ${BASE_URL}/api-docs.json`);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new APITester();
  tester.runAllTests().catch(console.error);
}

export { APITester };
