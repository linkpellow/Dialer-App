import { Router, Request, Response } from 'express';
// jwt import no longer needed; token generation handled by utils/jwt
import User from '../models/User';
import { authenticate } from '../middleware/auth';
import { generateToken } from '../utils/jwt';
// NOTE: generateToken is re-exported from utils/jwt and already applies the
// global JWT secret & expiration settings, so we remove the route-specific
// duplicate implementation above.

const router = Router();

// Register
router.post('/register', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const user = new User({ email, password });
    await user.save();

    const token = generateToken({ userId: (user as any)._id.toString(), email: user.email });
    return res.status(201).json({ token, user: { id: (user as any)._id, email: user.email } });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken({ userId: (user as any)._id.toString(), email: user.email });
    return res.json({ token, user: { id: (user as any)._id, email: user.email } });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// Validate token
router.get('/validate', authenticate, async (req: Request, res: Response) => {
  try {
    const user = await User.findById((req as any).user.userId).select('-password').lean();
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    return res.json({ user });
  } catch (error) {
    console.error('Token validation error:', error);
    return res.status(500).json({ error: 'Token validation failed' });
  }
});

export default router;
