import { Form, Input, Button, Alert } from "antd";
import { MobileOutlined, MailOutlined, LockOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { loginUser } from "../../features/auth/authSlice";
import type { RootState, AppDispatch } from "../../store";
import { useStoreLogo } from "../../hooks/useStoreLogo";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

export default function Login() {
  const logo = useStoreLogo();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useSelector(
    (state: RootState) => state.auth,
  );

  // Redirect to where the user was trying to go, or home
  const from = (location.state as any)?.from?.pathname || "/";

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, navigate, from]);

  const onFinish = (values: { identifier: string; password: string }) => {
    const id = values.identifier.trim();
    if (PHONE_RE.test(id)) {
      dispatch(loginUser({ phone: id, password: values.password }));
    } else {
      dispatch(loginUser({ email: id, password: values.password }));
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <aside className="auth-brand">
          <img src={logo} alt="Ethnic Fashion" />
          <h3>Welcome back</h3>
          <p>Sign in to explore handcrafted sarees, lehengas and jewellery.</p>
          <ul className="auth-perks">
            <li>Track your orders in one place</li>
            <li>Save favourites to your wishlist</li>
            <li>Faster, secure checkout</li>
          </ul>
        </aside>

        <section className="auth-form">
          <h2>Sign In</h2>
          <p className="auth-sub">
            New here? <Link to="/register">Create an account</Link>
          </p>

          {error && (
            <Alert message={error} type="error" showIcon className="mb-3" />
          )}

          <Form layout="vertical" onFinish={onFinish}>
            <Form.Item
              validateTrigger={["onChange", "onBlur"]}
              name="identifier"
              label="Email or Mobile Number"
              rules={[
                {
                  required: true,
                  message: "Enter your email or mobile number",
                },
                {
                  validateTrigger: "onBlur",
                  validator(_, value) {
                    if (
                      !value ||
                      EMAIL_RE.test(value.trim()) ||
                      PHONE_RE.test(value.trim())
                    ) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error(
                        "Enter a valid email or 10-digit mobile number",
                      ),
                    );
                  },
                },
              ]}
            >
              <Input
                prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
                suffix={<MobileOutlined style={{ color: "#bfbfbf" }} />}
                placeholder="email@example.com or 9876543210"
                size="large"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              validateTrigger={["onChange", "onBlur"]}
              name="password"
              label="Password"
              rules={[{ required: true, message: "Password is required" }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                placeholder="Enter your password"
                size="large"
                autoComplete="current-password"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              size="large"
              className="btnPrimary auth-submit"
            >
              Sign In
            </Button>
          </Form>
          <p className="auth-footnote">
            Your details are encrypted and never shared.
          </p>
        </section>
      </div>
    </div>
  );
}
