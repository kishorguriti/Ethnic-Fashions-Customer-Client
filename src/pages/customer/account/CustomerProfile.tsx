import { useEffect, useState } from "react";
import { Form, Input, Button, Card, Row, Col, Typography, Alert, Divider, Avatar, Tag, Upload, Switch, message } from "antd";
import { UserOutlined, PhoneOutlined, MailOutlined, EditOutlined, SaveOutlined, CameraOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import type { UploadProps } from "antd";
import { useSelector } from "react-redux";
import { useAppDispatch } from "../../../hooks";
import { updateProfile, uploadAvatar, removeAvatar, clearAuthError } from "../../../features/auth/authSlice";
import { changePasswordApi, getProfile, updateProfileApi } from "../../../services/customerApi";
import type { RootState } from "../../../store";

const { Title, Text } = Typography;

const CustomerProfile = () => {
  const dispatch = useAppDispatch();
  const { user, loading, error } = useSelector((state: RootState) => state.auth);
  const [profileForm] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // Populate form when user data is available
  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        name:  user.name  || "",
        email: user.email || "",
      });
    }
  }, [user, profileForm]);

  const handleSave = async (values: { name: string; email: string }) => {
    const result = await dispatch(updateProfile({ name: values.name, email: values.email }));
    if (updateProfile.fulfilled.match(result)) {
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleCancel = () => {
    profileForm.setFieldsValue({ name: user?.name || "", email: user?.email || "" });
    setEditing(false);
    dispatch(clearAuthError());
  };

  const displayName = user?.name || user?.phone || "Customer";
  const initials = displayName.charAt(0).toUpperCase();

  const handleAvatarUpload: UploadProps["beforeUpload"] = async (file) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      message.error("Only JPEG, PNG, and WebP images are allowed");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error("Image must be smaller than 5MB");
      return false;
    }

    setAvatarUploading(true);
    const result = await dispatch(uploadAvatar(file as File));
    setAvatarUploading(false);

    if (uploadAvatar.fulfilled.match(result)) {
      message.success("Profile picture updated");
    } else {
      message.error((result.payload as string) || "Failed to upload profile picture");
    }
    return false;
  };

  const handleAvatarRemove = async () => {
    setAvatarUploading(true);
    const result = await dispatch(removeAvatar());
    setAvatarUploading(false);

    if (removeAvatar.fulfilled.match(result)) {
      message.success("Profile picture removed");
    } else {
      message.error((result.payload as string) || "Failed to remove profile picture");
    }
  };

  return (
    <div className="customer-profile-page">
      {/* ── Profile Header Card ── */}
      <Card className="profile-card mb-4" bordered={false} style={{ borderRadius: 12 }}>
        <div className="d-flex align-items-center gap-4 flex-wrap">
          <div className="position-relative" style={{ flexShrink: 0 }}>
            <Avatar
              size={80}
              src={user?.avatarUrl || undefined}
              style={{ background: "linear-gradient(135deg, #8e2de2, #f209a2)", fontSize: 32 }}
            >
              {!user?.avatarUrl && initials}
            </Avatar>
            <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} beforeUpload={handleAvatarUpload}>
              <Button
                shape="circle"
                size="small"
                icon={avatarUploading ? <LoadingOutlined /> : <CameraOutlined />}
                disabled={avatarUploading}
                className="position-absolute"
                style={{ bottom: -2, right: -2 }}
              />
            </Upload>
            {user?.avatarUrl && (
              <Button
                shape="circle"
                size="small"
                danger
                icon={<DeleteOutlined />}
                disabled={avatarUploading}
                onClick={handleAvatarRemove}
                className="position-absolute"
                style={{ bottom: -2, left: -2 }}
              />
            )}
          </div>
          <div>
            <Title level={4} className="m-0">{displayName}</Title>
            <div className="d-flex gap-2 flex-wrap mt-1">
              {user?.phone && (
                <Tag icon={<PhoneOutlined />} color="blue">+91 {user.phone}</Tag>
              )}
              {user?.email && (
                <Tag icon={<MailOutlined />} color="purple">{user.email}</Tag>
              )}
              {user?.isPhoneVerified && (
                <Tag color="success">Phone Verified</Tag>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* ── Edit Profile Card ── */}
      <Card
        className="profile-card"
        bordered={false}
        style={{ borderRadius: 12 }}
        title={
          <div className="d-flex justify-content-between align-items-center">
            <span>Profile Details</span>
            {!editing && (
              <Button
                icon={<EditOutlined />}
                size="small"
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
            )}
          </div>
        }
      >
        {saved && (
          <Alert message="Profile updated successfully!" type="success" showIcon className="mb-3" />
        )}
        {error && (
          <Alert message={error} type="error" showIcon className="mb-3" />
        )}

        <Form form={profileForm} layout="vertical" onFinish={handleSave}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Full Name" name="name">
                <Input
                  prefix={<UserOutlined />}
                  placeholder="Your full name"
                  disabled={!editing}
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Email" name="email" rules={[{ type: "email", message: "Enter a valid email" }]}>
                <Input
                  prefix={<MailOutlined />}
                  placeholder="your@email.com"
                  disabled={!editing}
                  size="large"
                />
              </Form.Item>
            </Col>
          </Row>

          {/* Phone is read-only — cannot be changed without OTP */}
          <Form.Item label="Mobile Number">
            <Input
              prefix={<PhoneOutlined />}
              value={user?.phone ? `+91 ${user.phone}` : ""}
              disabled
              size="large"
              suffix={user?.isPhoneVerified ? <Tag color="success" style={{ marginRight: 0 }}>Verified</Tag> : null}
            />
          </Form.Item>

          {editing && (
            <div className="d-flex gap-2 mt-2">
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                icon={<SaveOutlined />}
                className="btnPrimary"
              >
                Save Changes
              </Button>
              <Button onClick={handleCancel}>Cancel</Button>
            </div>
          )}
        </Form>
      </Card>

      <Divider />

      {/* ── Email Preferences Card ── */}
      <Card className="profile-card" bordered={false} style={{ borderRadius: 12 }} title="Email Preferences">
        <EmailPreferences hasEmail={!!user?.email} />
      </Card>

      <Divider />

      {/* ── Change Password Card ── */}
      <Card className="profile-card" bordered={false} style={{ borderRadius: 12 }} title="Change Password">
        <Text type="secondary" className="d-block mb-3 small">
          Use your current password to set a new one.
        </Text>
        <PasswordForm />
      </Card>
    </div>
  );
};

// Promotional email opt-in. Order updates are always emailed and are not affected.
const EmailPreferences = ({ hasEmail }: { hasEmail: boolean }) => {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile()
      .then((u) => setEnabled(u?.emailMarketing !== false))
      .catch(() => setEnabled(true));
  }, []);

  const toggle = async (value: boolean) => {
    setSaving(true);
    try {
      await updateProfileApi({ emailMarketing: value });
      setEnabled(value);
      message.success(value ? "You'll receive offers and new arrivals by email" : "Promotional emails turned off");
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not update preference");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center gap-3">
        <div>
          <Text strong className="d-block">New arrivals &amp; offers</Text>
          <Text type="secondary" className="small">
            Get an email when we launch new products or offers. Order updates are always sent.
          </Text>
        </div>
        <Switch checked={!!enabled} loading={enabled === null || saving} onChange={toggle} />
      </div>
      {!hasEmail && (
        <Alert className="mt-3" type="info" showIcon message="Add an email address above to receive order updates and offers." />
      )}
    </div>
  );
};

// Separate component to keep form state isolated
const PasswordForm = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (values: { currentPassword: string; newPassword: string }) => {
    setLoading(true);
    setStatus("idle");
    try {
      await changePasswordApi({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      setStatus("success");
      form.resetFields();
      setTimeout(() => setStatus("idle"), 4000);
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.response?.data?.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ maxWidth: 400 }}>
      {status === "success" && (
        <Alert message="Password updated successfully!" type="success" showIcon className="mb-3" />
      )}
      {status === "error" && (
        <Alert message={errorMsg} type="error" showIcon className="mb-3" />
      )}
      <Form.Item
        name="currentPassword"
        label="Current Password"
        rules={[{ required: true, message: "Enter your current password" }]}
      >
        <Input.Password size="large" />
      </Form.Item>
      <Form.Item
        name="newPassword"
        label="New Password"
        rules={[{ required: true, min: 6, message: "Minimum 6 characters" }]}
      >
        <Input.Password size="large" />
      </Form.Item>
      <Form.Item
        name="confirmPassword"
        label="Confirm New Password"
        dependencies={["newPassword"]}
        rules={[
          { required: true, message: "Confirm your new password" },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue("newPassword") === value) return Promise.resolve();
              return Promise.reject(new Error("Passwords do not match"));
            },
          }),
        ]}
      >
        <Input.Password size="large" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={loading} className="btnPrimary">
        Update Password
      </Button>
    </Form>
  );
};

export default CustomerProfile;
