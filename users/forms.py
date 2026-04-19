from django import forms
from django.contrib.auth import authenticate, password_validation
from django.core.exceptions import ValidationError

from .models import CustomUser


class RegisterForm(forms.ModelForm):
    password = forms.CharField(strip=False)
    confirm_password = forms.CharField(strip=False)
    remember_me = forms.BooleanField(required=False)

    class Meta:
        model = CustomUser
        fields = ('full_name', 'email', 'phone_number', 'institution', 'address')

    def clean_email(self):
        email = self.cleaned_data['email'].strip().lower()
        if CustomUser.objects.filter(email=email).exists():
            raise ValidationError('Email ini sudah terdaftar.')
        return email

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get('password')
        confirm_password = cleaned_data.get('confirm_password')

        if password != confirm_password:
            self.add_error('confirm_password', 'Konfirmasi password tidak cocok.')

        if password:
            candidate_user = CustomUser(
                email=cleaned_data.get('email', ''),
                full_name=cleaned_data.get('full_name', ''),
            )
            try:
                password_validation.validate_password(password, candidate_user)
            except ValidationError as exc:
                self.add_error('password', exc)

        return cleaned_data

    def save(self, commit=True):
        user = super().save(commit=False)
        user.username = CustomUser.generate_unique_username(user.email)
        user.set_password(self.cleaned_data['password'])
        if commit:
            user.save()
        return user


class LoginForm(forms.Form):
    email = forms.EmailField()
    password = forms.CharField(strip=False)
    remember_me = forms.BooleanField(required=False)

    def __init__(self, request=None, *args, **kwargs):
        self.request = request
        self.user = None
        super().__init__(*args, **kwargs)

    def clean_email(self):
        return self.cleaned_data['email'].strip().lower()

    def clean(self):
        cleaned_data = super().clean()
        email = cleaned_data.get('email')
        password = cleaned_data.get('password')

        if email and password:
            self.user = authenticate(self.request, email=email, password=password)
            if self.user is None:
                raise ValidationError('Email atau password tidak valid.')

        return cleaned_data


class ForgotAccountForm(forms.Form):
    email = forms.EmailField()

    def clean_email(self):
        return self.cleaned_data['email'].strip().lower()


class ResetPasswordForm(forms.Form):
    email = forms.EmailField()
    recovery_code = forms.CharField(max_length=6)
    password = forms.CharField(strip=False)
    confirm_password = forms.CharField(strip=False)
    remember_me = forms.BooleanField(required=False)

    def __init__(self, *args, **kwargs):
        self.user = None
        super().__init__(*args, **kwargs)

    def clean_email(self):
        return self.cleaned_data['email'].strip().lower()

    def clean(self):
        cleaned_data = super().clean()
        email = cleaned_data.get('email')
        recovery_code = cleaned_data.get('recovery_code')
        password = cleaned_data.get('password')
        confirm_password = cleaned_data.get('confirm_password')

        if password != confirm_password:
            self.add_error('confirm_password', 'Konfirmasi password tidak cocok.')

        if email and recovery_code:
            self.user = CustomUser.objects.filter(email=email).first()
            if self.user is None or not self.user.verify_recovery_code(recovery_code):
                raise ValidationError('Kode pemulihan atau email tidak valid.')

        if password and self.user is not None:
            try:
                password_validation.validate_password(password, self.user)
            except ValidationError as exc:
                self.add_error('password', exc)

        return cleaned_data


class ProfileUpdateForm(forms.ModelForm):
    class Meta:
        model = CustomUser
        fields = ('full_name', 'email', 'phone_number', 'institution', 'address')

    def clean_email(self):
        email = self.cleaned_data['email'].strip().lower()
        queryset = CustomUser.objects.filter(email=email)
        if self.instance.pk:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise ValidationError('Email ini sudah digunakan akun lain.')
        return email
