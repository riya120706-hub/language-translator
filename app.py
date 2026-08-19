import os
import re
from datetime import datetime, date
import requests
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, make_response
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash

from config import Config
from models import db, User, Translation

# Supported languages list and codes
SUPPORTED_LANGUAGES = [
    {"code": "en", "name": "English"},
    {"code": "hi", "name": "Hindi (हिंदी)"},
    {"code": "te", "name": "Telugu (తెలుగు)"},
    {"code": "ta", "name": "Tamil (தமிழ்)"},
    {"code": "kn", "name": "Kannada (ಕನ್ನಡ)"},
    {"code": "ml", "name": "Malayalam (മലയാളം)"},
    {"code": "bn", "name": "Bengali (বাংলা)"},
    {"code": "mr", "name": "Marathi (मराठी)"},
    {"code": "gu", "name": "Gujarati (ગુજરાતી)"},
    {"code": "pa", "name": "Punjabi (ਪੰਜਾਬੀ)"},
    {"code": "ur", "name": "Urdu (اردو)"},
    {"code": "fr", "name": "French (Français)"},
    {"code": "de", "name": "German (Deutsch)"},
    {"code": "es", "name": "Spanish (Español)"},
    {"code": "it", "name": "Italian (Italiano)"},
    {"code": "pt", "name": "Portuguese (Português)"},
    {"code": "ja", "name": "Japanese (日本語)"},
    {"code": "ko", "name": "Korean (한국어)"},
    {"code": "zh", "name": "Chinese (中文)"},
    {"code": "ar", "name": "Arabic (العربية)"},
    {"code": "ru", "name": "Russian (Русский)"}
]

VALID_LANG_CODES = {lang["code"]: lang["name"] for lang in SUPPORTED_LANGUAGES}

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Ensure instance directory exists
    instance_path = os.path.join(app.root_path, 'instance')
    os.makedirs(instance_path, exist_ok=True)

    db.init_app(app)

    login_manager = LoginManager()
    login_manager.init_app(app)
    login_manager.login_view = 'login'
    login_manager.login_message = 'Please log in to access this page.'
    login_manager.login_message_category = 'warning'

    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))

    # Anti-cache header for protected routes
    @app.after_request
    def add_header(response):
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '-1'
        return response

    with app.app_context():
        db.create_all()

    # Context processor for templates
    @app.context_processor
    def inject_globals():
        return {
            'supported_languages': SUPPORTED_LANGUAGES,
            'now': datetime.utcnow()
        }

    # ------------------ PUBLIC ROUTES ------------------ #

    @app.route('/')
    def index():
        return render_template('index.html')

    @app.route('/register', methods=['GET', 'POST'])
    def register():
        if current_user.is_authenticated:
            return redirect(url_for('dashboard'))

        if request.method == 'POST':
            name = request.form.get('name', '').strip()
            username = request.form.get('username', '').strip().lower()
            email = request.form.get('email', '').strip().lower()
            password = request.form.get('password', '')
            confirm_password = request.form.get('confirm_password', '')

            # Server-side validation
            errors = []
            if not name or not username or not email or not password or not confirm_password:
                errors.append("All fields are required.")
            
            if len(username) < 3:
                errors.append("Username must be at least 3 characters long.")
            
            if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
                errors.append("Please enter a valid email address.")
            
            if len(password) < 6:
                errors.append("Password must be at least 6 characters long.")
            
            if password != confirm_password:
                errors.append("Passwords do not match.")
            
            if User.query.filter_by(username=username).first():
                errors.append("Username is already taken.")

            if User.query.filter_by(email=email).first():
                errors.append("Email address is already registered.")

            if errors:
                for error in errors:
                    flash(error, 'error')
                return render_template('register.html', name=name, username=username, email=email)

            # Create user
            user = User(name=name, username=username, email=email)
            user.set_password(password)
            db.session.add(user)
            db.session.commit()

            # Log user in automatically
            login_user(user)
            flash("Account created successfully! Welcome to LinguaTranslate.", "success")
            return redirect(url_for('dashboard'))

        return render_template('register.html')

    @app.route('/login', methods=['GET', 'POST'])
    def login():
        if current_user.is_authenticated:
            return redirect(url_for('dashboard'))

        if request.method == 'POST':
            identifier = request.form.get('identifier', '').strip().lower()
            password = request.form.get('password', '')
            remember = True if request.form.get('remember') else False

            if not identifier or not password:
                flash("Please enter both email/username and password.", "error")
                return render_template('login.html', identifier=identifier)

            # Check by email or username
            user = User.query.filter(
                (User.email == identifier) | (User.username == identifier)
            ).first()

            if not user or not user.check_password(password):
                flash("Invalid username/email or password.", "error")
                return render_template('login.html', identifier=identifier)

            login_user(user, remember=remember)
            flash(f"Welcome back, {user.name}!", "success")
            
            next_page = request.args.get('next')
            if not next_page or not next_page.startswith('/'):
                next_page = url_for('dashboard')
            return redirect(next_page)

        return render_template('login.html')

    @app.route('/logout')
    @login_required
    def logout():
        logout_user()
        flash("You have been logged out successfully.", "info")
        return redirect(url_for('index'))

    @app.route('/forgot-password', methods=['GET', 'POST'])
    def forgot_password():
        if request.method == 'POST':
            email = request.form.get('email', '').strip()
            if email:
                flash("Password reset functionality requires email configuration.", "info")
            else:
                flash("Please enter a valid email address.", "error")
        return render_template('forgot_password.html')

    # ------------------ PROTECTED ROUTES ------------------ #

    @app.route('/dashboard')
    @login_required
    def dashboard():
        # Get statistics for current user
        user_id = current_user.id
        total_translations = Translation.query.filter_by(user_id=user_id).count()
        
        # Unique target languages
        unique_langs_query = db.session.query(Translation.target_language)\
            .filter_by(user_id=user_id).distinct().all()
        languages_used = len(unique_langs_query)

        # Translations created today
        today_start = datetime.combine(date.today(), datetime.min.time())
        translations_today = Translation.query.filter(
            Translation.user_id == user_id,
            Translation.created_at >= today_start
        ).count()

        # Recent 5 translations
        recent_translations = Translation.query.filter_by(user_id=user_id)\
            .order_by(Translation.created_at.desc()).limit(5).all()

        return render_template(
            'dashboard.html',
            total_translations=total_translations,
            languages_used=languages_used,
            translations_today=translations_today,
            recent_translations=recent_translations,
            lang_map=VALID_LANG_CODES
        )

    @app.route('/translate', methods=['GET', 'POST'])
    @login_required
    def translate():
        if request.method == 'POST':
            # Handle JSON AJAX translation request
            data = request.get_json() or {}
            original_text = data.get('text', '').strip()
            source_lang = data.get('source', 'en').strip()
            target_lang = data.get('target', 'hi').strip()

            if not original_text:
                return jsonify({"success": False, "error": "Please enter text to translate."}), 400

            if source_lang not in VALID_LANG_CODES or target_lang not in VALID_LANG_CODES:
                return jsonify({"success": False, "error": "Invalid language selected."}), 400

            if source_lang == target_lang:
                return jsonify({"success": True, "translated_text": original_text})

            try:
                # Call MyMemory Translation API
                # API format: https://api.mymemory.translated.net/get?q=STRING&langpair=SOURCE|TARGET
                url = "https://api.mymemory.translated.net/get"
                langpair = f"{source_lang}|{target_lang}"
                params = {
                    "q": original_text,
                    "langpair": langpair
                }
                
                api_key = app.config.get("TRANSLATION_API_KEY")
                if api_key:
                    params["key"] = api_key

                headers = {
                    "User-Agent": "LinguaTranslate/1.0 (Flask Application)"
                }

                response = requests.get(url, params=params, headers=headers, timeout=10)
                
                if response.status_code == 200:
                    res_json = response.json()
                    responseData = res_json.get("responseData", {})
                    translated_text = responseData.get("translatedText", "")
                    
                    if not translated_text:
                        # Fallback to matches if available
                        matches = res_json.get("matches", [])
                        if matches and len(matches) > 0:
                            translated_text = matches[0].get("translation", "")

                    if translated_text:
                        # Save to database
                        new_translation = Translation(
                            user_id=current_user.id,
                            source_language=source_lang,
                            target_language=target_lang,
                            original_text=original_text,
                            translated_text=translated_text
                        )
                        db.session.add(new_translation)
                        db.session.commit()

                        return jsonify({
                            "success": True,
                            "translated_text": translated_text,
                            "id": new_translation.id
                        })
                    else:
                        return jsonify({"success": False, "error": "Unable to process translation. Please try again."}), 500
                else:
                    return jsonify({"success": False, "error": f"Translation service error (Status: {response.status_code})"}), 502

            except requests.exceptions.Timeout:
                return jsonify({"success": False, "error": "Translation service timed out. Please check network connection."}), 504
            except Exception as e:
                return jsonify({"success": False, "error": "An unexpected error occurred during translation."}), 500

        return render_template('translate.html', lang_map=VALID_LANG_CODES)

    @app.route('/history')
    @login_required
    def history():
        return render_template('history.html', lang_map=VALID_LANG_CODES)

    @app.route('/api/history', methods=['GET'])
    @login_required
    def get_history():
        translations = Translation.query.filter_by(user_id=current_user.id)\
            .order_by(Translation.created_at.desc()).all()
        return jsonify({
            "success": True,
            "data": [t.to_dict() for t in translations]
        })

    @app.route('/api/history/<int:translation_id>', methods=['DELETE'])
    @login_required
    def delete_history_item(translation_id):
        item = Translation.query.filter_by(id=translation_id, user_id=current_user.id).first()
        if not item:
            return jsonify({"success": False, "error": "Translation item not found."}), 404
        
        db.session.delete(item)
        db.session.commit()
        return jsonify({"success": True, "message": "Translation deleted successfully."})

    @app.route('/api/history/clear', methods=['POST', 'DELETE'])
    @login_required
    def clear_history():
        Translation.query.filter_by(user_id=current_user.id).delete()
        db.session.commit()
        return jsonify({"success": True, "message": "All translation history cleared successfully."})

    @app.route('/profile', methods=['GET', 'POST'])
    @login_required
    def profile():
        if request.method == 'POST':
            action = request.form.get('action')

            if action == 'update_info':
                name = request.form.get('name', '').strip()
                username = request.form.get('username', '').strip().lower()
                email = request.form.get('email', '').strip().lower()

                if not name or not username or not email:
                    flash("All profile fields are required.", "error")
                    return redirect(url_for('profile'))

                # Unique checks
                existing_user = User.query.filter(User.username == username, User.id != current_user.id).first()
                if existing_user:
                    flash("Username is already taken by another account.", "error")
                    return redirect(url_for('profile'))

                existing_email = User.query.filter(User.email == email, User.id != current_user.id).first()
                if existing_email:
                    flash("Email address is already in use by another account.", "error")
                    return redirect(url_for('profile'))

                current_user.name = name
                current_user.username = username
                current_user.email = email
                db.session.commit()
                flash("Profile updated successfully!", "success")
                return redirect(url_for('profile'))

            elif action == 'change_password':
                current_password = request.form.get('current_password', '')
                new_password = request.form.get('new_password', '')
                confirm_new_password = request.form.get('confirm_new_password', '')

                if not current_user.check_password(current_password):
                    flash("Incorrect current password.", "error")
                    return redirect(url_for('profile'))

                if len(new_password) < 6:
                    flash("New password must be at least 6 characters long.", "error")
                    return redirect(url_for('profile'))

                if new_password != confirm_new_password:
                    flash("New passwords do not match.", "error")
                    return redirect(url_for('profile'))

                current_user.set_password(new_password)
                db.session.commit()
                flash("Password changed successfully!", "success")
                return redirect(url_for('profile'))

        return render_template('profile.html')

    @app.route('/profile/delete-account', methods=['POST'])
    @login_required
    def delete_account():
        user = User.query.get(current_user.id)
        if user:
            logout_user()
            db.session.delete(user)
            db.session.commit()
            flash("Your account and all associated translations have been permanently deleted.", "info")
        return redirect(url_for('index'))

    @app.route('/settings')
    @login_required
    def settings():
        return render_template('settings.html')

    # Error handlers
    @app.errorhandler(404)
    def page_not_found(e):
        return render_template('base.html', page_error="404 - Page Not Found"), 404

    @app.errorhandler(500)
    def internal_server_error(e):
        return render_template('base.html', page_error="500 - Internal Server Error"), 500

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='127.0.0.1', port=5000)
