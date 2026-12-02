// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package models

import (
	"fmt"
	"sort"
	"strconv"
	"time"

	"code.vikunja.io/api/pkg/config"
	"code.vikunja.io/api/pkg/cron"
	"code.vikunja.io/api/pkg/db"
	"code.vikunja.io/api/pkg/i18n"
	"code.vikunja.io/api/pkg/log"
	"code.vikunja.io/api/pkg/modules/keyvalue"
	"code.vikunja.io/api/pkg/notifications"
	"code.vikunja.io/api/pkg/user"

	"xorm.io/builder"
	"xorm.io/xorm"
)

func dailyTaskEmailTime(account *user.User, localTime time.Time) (time.Time, error) {
	clock := account.OverdueTasksRemindersTime
	if clock == "" {
		clock = config.DefaultSettingsOverdueTaskRemindersTime.GetString()
	}
	if clock == "" {
		clock = "09:00"
	}
	tm, err := time.Parse("15:04", clock)
	if err != nil {
		return time.Time{}, err
	}
	return time.Date(localTime.Year(), localTime.Month(), localTime.Day(), tm.Hour(), tm.Minute(), 0, 0, localTime.Location()), nil
}

func reminderLocation(zone string) (*time.Location, error) {
	if zone == "" {
		return config.GetTimeZone(), nil
	}
	return time.LoadLocation(zone)
}

type dueTodayEmail struct {
	recipient *user.User
	day       time.Time
	tasks     []*Task
}

func findDueTodayEmails(s *xorm.Session, now time.Time) (map[int64]*dueTodayEmail, error) {
	now = now.UTC().Truncate(time.Minute)
	// A local day can be 25 hours long and start before or end after today in UTC.
	var ids []int64
	err := s.Table(&Task{}).
		Join("INNER", "projects", "projects.id = tasks.project_id").
		Where(builder.And(
			builder.Gte{"tasks.due_date": now.Add(-26 * time.Hour).Format(dbTimeFormat)},
			builder.Lt{"tasks.due_date": now.Add(26 * time.Hour).Format(dbTimeFormat)},
			builder.Eq{"tasks.done": false, "projects.is_archived": false},
			builder.IsNull{"tasks.deleted_at"},
			builder.IsNull{"projects.deleted_at"},
		)).
		Cols("tasks.id").Find(&ids)
	if err != nil {
		return nil, err
	}

	emails := make(map[int64]*dueTodayEmail)
	// The subscriptions query uses several copies of the ID list.
	for first := 0; first < len(ids); first += 100 {
		recipients, err := getTaskUsersForTasks(s, ids[first:min(first+100, len(ids))], builder.Eq{"users.email_reminders_enabled": true})
		if err != nil {
			return nil, err
		}
		for _, entry := range recipients {
			loc, err := reminderLocation(entry.User.Timezone)
			if err != nil {
				continue
			}
			localNow := now.In(loc)
			scheduled, err := dailyTaskEmailTime(entry.User, localNow)
			if err != nil || !scheduled.Equal(now) {
				continue
			}
			day := time.Date(localNow.Year(), localNow.Month(), localNow.Day(), 0, 0, 0, 0, loc)
			if entry.Task.DueDate.Before(day) || !entry.Task.DueDate.Before(day.AddDate(0, 0, 1)) {
				continue
			}
			email := emails[entry.User.ID]
			if email == nil {
				email = &dueTodayEmail{recipient: entry.User, day: day}
				emails[entry.User.ID] = email
			}
			email.tasks = append(email.tasks, entry.Task)
		}
	}
	return emails, nil
}

func (n *dueTodayEmail) ToMail(lang string) *notifications.Mail {
	m := notifications.NewMail().
		IncludeLinkToSettings(lang).
		Subject(i18n.T(lang, "notifications.task.due_today.subject")).
		Greeting(i18n.T(lang, "notifications.greeting", n.recipient.GetName())).
		Line(i18n.T(lang, "notifications.task.due_today.message"))
	sort.Slice(n.tasks, func(i, j int) bool {
		if n.tasks[i].DueDate.Equal(n.tasks[j].DueDate) {
			return n.tasks[i].ID < n.tasks[j].ID
		}
		return n.tasks[i].DueDate.Before(n.tasks[j].DueDate)
	})
	for _, task := range n.tasks {
		url := config.ServicePublicURL.GetString() + "tasks/" + strconv.FormatInt(task.ID, 10)
		m.Line("- [" + notifications.EscapeMarkdown(task.Title) + "](" + url + ")")
	}
	return m
}

func (*dueTodayEmail) ToDB() interface{} { return nil }

func (*dueTodayEmail) Name() string { return "task.due_today" }

// RegisterDueTodayEmailCron schedules the optional daily email summaries.
func RegisterDueTodayEmailCron() {
	if !config.ServiceEnableDueTodayEmail.GetBool() || !config.ServiceEnableEmailReminders.GetBool() || !config.MailerEnabled.GetBool() {
		return
	}
	if err := cron.Schedule("* * * * *", func() {
		s := db.NewSession()
		defer s.Close()
		emails, err := findDueTodayEmails(s, time.Now())
		if err != nil {
			log.Errorf("Could not prepare due-today emails: %s", err)
			return
		}
		for id, email := range emails {
			key := fmt.Sprintf("due_today_email:%d:%s", id, email.day.Format(time.DateOnly))
			claims, err := keyvalue.IncrByWithTTL(key, 1, 26*time.Hour)
			if err != nil {
				log.Errorf("Could not claim due-today email for user %d: %s", id, err)
				continue
			}
			if claims == 1 {
				if err := notifications.Notify(email.recipient, email, s); err != nil {
					log.Errorf("Could not send due-today email to user %d: %s", id, err)
				}
			}
		}
	}); err != nil {
		log.Fatalf("Could not register due-today email cron: %s", err)
	}
}
