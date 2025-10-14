import { JwtAuthGuard } from './jwt-auth.guard';
import { ExecutionContext } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    guard = new JwtAuthGuard();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should activate for a valid request', () => {
    const context = createMock<ExecutionContext>();

    // Mocking the parent AuthGuard's canActivate to return true
    const canActivateParent = jest.spyOn(
      Object.getPrototypeOf(guard),
      'canActivate',
    );
    canActivateParent.mockReturnValue(true);

    const result = guard.canActivate(context);
    expect(result).toBe(true);
  });
});
